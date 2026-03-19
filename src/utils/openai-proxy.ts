import { NextResponse } from 'next/server';
import { getRuntimeAiConfig } from '@/actions/app-config';
import { DEFAULT_OPENAI_ENDPOINT, buildOpenAIUrl, resolveConfiguredOpenAIEndpoint, resolveRuntimeServiceConfig } from '@/utils/runtime-ai';

type JsonObject = Record<string, unknown>;
type RuntimeAiService = 'chat' | 'tts' | 'transcription';

type ProxyOptions = {
    pathSegments?: string[];
    defaultPath?: string;
    legacyChatTransform?: boolean;
    explicitEndpoint?: string | null;
    service?: RuntimeAiService;
};

type ProxyErrorCode =
    | 'missing_api_key'
    | 'invalid_json'
    | 'invalid_json_object'
    | 'client_closed_request'
    | 'upstream_timeout'
    | 'upstream_unreachable';

type ProxyErrorPayload = {
    error: {
        code: ProxyErrorCode;
        message: string;
        status: number;
        service: RuntimeAiService;
        retryable: boolean;
        upstreamAborted?: boolean;
        timeoutMs?: number;
    };
};

const BLOCKED_FORWARD_HEADERS = new Set(['authorization', 'host', 'content-length', 'connection']);
const BLOCKED_RESPONSE_HEADERS = new Set(['content-length', 'connection', 'transfer-encoding', 'content-encoding']);
const DEFAULT_UPSTREAM_TIMEOUT_MS = 120_000;
const CLIENT_CLOSED_REQUEST_STATUS = 499;

function getUpstreamTimeoutMs() {
    const rawValue = process.env.OPENAI_PROXY_TIMEOUT_MS?.trim();
    const parsed = rawValue ? Number.parseInt(rawValue, 10) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_UPSTREAM_TIMEOUT_MS;
}

function buildProxyErrorResponse(
    service: RuntimeAiService,
    status: number,
    code: ProxyErrorCode,
    message: string,
    options: {
        retryable?: boolean;
        upstreamAborted?: boolean;
        timeoutMs?: number;
    } = {},
) {
    const payload: ProxyErrorPayload = {
        error: {
            code,
            message,
            status,
            service,
            retryable: options.retryable ?? false,
        },
    };

    if (typeof options.upstreamAborted === 'boolean') {
        payload.error.upstreamAborted = options.upstreamAborted;
    }

    if (typeof options.timeoutMs === 'number') {
        payload.error.timeoutMs = options.timeoutMs;
    }

    return NextResponse.json(payload, {
        status,
        headers: {
            'x-guudevr-proxy-error-code': code,
            'x-guudevr-proxy-service': service,
        },
    });
}

function isJsonObject(value: unknown): value is JsonObject {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLegacyPromptPayload(value: JsonObject): value is JsonObject & { prompt: string; content?: string } {
    return typeof value.prompt === 'string' && !('messages' in value);
}

function buildForwardPayload(input: JsonObject, defaultModel: string | null): JsonObject {
    if (isLegacyPromptPayload(input)) {
        const systemContent = typeof input.content === 'string' && input.content.trim().length > 0 ? input.content : 'You are a helpful assistant.';
        const payload: JsonObject = {
            messages: [
                { role: 'system', content: systemContent },
                { role: 'user', content: input.prompt },
            ],
        };

        if (defaultModel && (typeof payload.model !== 'string' || payload.model.trim().length === 0)) {
            payload.model = defaultModel;
        }

        return payload;
    }

    const payload: JsonObject = { ...input };
    if (defaultModel && (typeof payload.model !== 'string' || payload.model.trim().length === 0)) {
        payload.model = defaultModel;
    }

    return payload;
}

function buildForwardHeaders(request: Request, apiKey: string) {
    const headers = new Headers();

    request.headers.forEach((value, key) => {
        if (BLOCKED_FORWARD_HEADERS.has(key.toLowerCase())) return;
        headers.set(key, value);
    });

    headers.set('authorization', `Bearer ${apiKey}`);
    return headers;
}

function shouldTreatAsJson(contentType: string | null) {
    return !!contentType && contentType.toLowerCase().includes('application/json');
}

function shouldInjectDefaultModel(targetUrl: URL) {
    return targetUrl.pathname.endsWith('/chat/completions');
}

function buildTargetUrl(request: Request, openAIEndpoint: string, options: ProxyOptions) {
    const { pathSegments = [], defaultPath, explicitEndpoint } = options;
    const incomingUrl = new URL(request.url);
    const requestedPath = pathSegments.length > 0 ? `/${pathSegments.join('/')}` : '';

    const configuredTarget =
        explicitEndpoint
            ? !requestedPath || (defaultPath && requestedPath === defaultPath)
                ? resolveConfiguredOpenAIEndpoint(explicitEndpoint, openAIEndpoint, defaultPath || '/chat/completions')
                : buildOpenAIUrl(explicitEndpoint, requestedPath)
            : pathSegments.length > 0
              ? buildOpenAIUrl(openAIEndpoint, pathSegments.join('/'))
              : defaultPath
                ? buildOpenAIUrl(openAIEndpoint, defaultPath)
                : openAIEndpoint || DEFAULT_OPENAI_ENDPOINT;

    const targetUrl = new URL(configuredTarget);
    targetUrl.search = incomingUrl.search;
    return targetUrl;
}

async function buildBody(request: Request, targetUrl: URL, defaultModel: string, legacyChatTransform: boolean, service: RuntimeAiService) {
    if (request.method === 'GET' || request.method === 'HEAD') return { body: undefined, contentType: null as string | null };

    const rawBuffer = Buffer.from(await request.arrayBuffer());
    if (rawBuffer.length === 0) return { body: undefined, contentType: null as string | null };

    const contentType = request.headers.get('content-type');
    if (!shouldTreatAsJson(contentType)) {
        return { body: rawBuffer, contentType };
    }

    const rawText = rawBuffer.toString('utf8').trim();
    if (!rawText) return { body: undefined, contentType: 'application/json' };

    let parsedBody: unknown;
    try {
        parsedBody = JSON.parse(rawText);
    } catch {
        if (legacyChatTransform) {
            return { error: buildProxyErrorResponse(service, 400, 'invalid_json', 'Invalid JSON body.') };
        }
        return { body: rawBuffer, contentType };
    }

    if (!isJsonObject(parsedBody)) {
        if (legacyChatTransform) {
            return { error: buildProxyErrorResponse(service, 400, 'invalid_json_object', 'JSON body must be an object.') };
        }
        return { body: rawBuffer, contentType };
    }

    const payload = legacyChatTransform
        ? buildForwardPayload(parsedBody, defaultModel)
        : shouldInjectDefaultModel(targetUrl)
          ? buildForwardPayload(parsedBody, defaultModel)
          : parsedBody;

    return {
        body: Buffer.from(JSON.stringify(payload)),
        contentType: 'application/json',
    };
}

function createUpstreamAbortController(requestSignal: AbortSignal, timeoutMs: number) {
    const controller = new AbortController();
    let timedOut = false;

    const onClientAbort = () => {
        controller.abort('client_aborted');
    };

    if (requestSignal.aborted) {
        onClientAbort();
    } else {
        requestSignal.addEventListener('abort', onClientAbort, { once: true });
    }

    const timeoutId = setTimeout(() => {
        timedOut = true;
        controller.abort('timeout');
    }, timeoutMs);

    const cleanup = () => {
        clearTimeout(timeoutId);
        requestSignal.removeEventListener('abort', onClientAbort);
    };

    return {
        signal: controller.signal,
        cleanup,
        didTimeout: () => timedOut,
    };
}

function createAbortableResponseBody(requestSignal: AbortSignal, responseBody: ReadableStream<Uint8Array> | null) {
    if (!responseBody) return null;

    const reader = responseBody.getReader();
    let cleanup = () => {};

    return new ReadableStream<Uint8Array>({
        start(controller) {
            const onClientAbort = () => {
                cleanup();
                void reader.cancel('client_aborted').catch(() => {});
                try {
                    controller.error(new Error('client_aborted'));
                } catch {
                    controller.close();
                }
            };

            cleanup = () => {
                requestSignal.removeEventListener('abort', onClientAbort);
            };

            if (requestSignal.aborted) {
                onClientAbort();
                return;
            }

            requestSignal.addEventListener('abort', onClientAbort, { once: true });

            const pump = async () => {
                try {
                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) {
                            cleanup();
                            controller.close();
                            return;
                        }

                        if (value) {
                            controller.enqueue(value);
                        }
                    }
                } catch (error) {
                    cleanup();
                    if (!requestSignal.aborted) {
                        controller.error(error);
                    }
                }
            };

            void pump();
        },
        cancel(reason) {
            cleanup();
            return reader.cancel(reason);
        },
    });
}

export async function proxyOpenAIRequest(request: Request, options: ProxyOptions = {}) {
    const runtimeConfig = await getRuntimeAiConfig();
    const service = options.service || 'chat';
    const { endpoint: configuredEndpoint, apiKey, credentialProvider } = resolveRuntimeServiceConfig(runtimeConfig, service);

    if (!apiKey) {
        return buildProxyErrorResponse(service, 500, 'missing_api_key', `${credentialProvider} api key is not configured.`);
    }

    const resolvedOptions = options.defaultPath && !options.explicitEndpoint ? { ...options, explicitEndpoint: configuredEndpoint } : options;
    const targetUrl = buildTargetUrl(request, runtimeConfig.openAIEndpoint, resolvedOptions);
    const forwardHeaders = buildForwardHeaders(request, apiKey);
    const bodyResult = await buildBody(request, targetUrl, service === 'chat' ? runtimeConfig.openWebUIModel : '', !!options.legacyChatTransform, service);

    if ('error' in bodyResult) return bodyResult.error;
    if (bodyResult.contentType) {
        forwardHeaders.set('content-type', bodyResult.contentType);
    }

    const timeoutMs = getUpstreamTimeoutMs();
    const upstreamAbort = createUpstreamAbortController(request.signal, timeoutMs);

    try {
        const upstreamResponse = await fetch(targetUrl, {
            method: request.method,
            headers: forwardHeaders,
            body: bodyResult.body,
            signal: upstreamAbort.signal,
        });

        const responseHeaders = new Headers();
        upstreamResponse.headers.forEach((value, key) => {
            if (BLOCKED_RESPONSE_HEADERS.has(key.toLowerCase())) return;
            responseHeaders.set(key, value);
        });

        const responseBody = createAbortableResponseBody(request.signal, upstreamResponse.body);
        return new NextResponse(responseBody, {
            status: upstreamResponse.status,
            headers: responseHeaders,
        });
    } catch (error) {
        if (upstreamAbort.didTimeout()) {
            return buildProxyErrorResponse(service, 504, 'upstream_timeout', `Upstream ${service} request timed out.`, {
                retryable: true,
                timeoutMs,
                upstreamAborted: true,
            });
        }

        if (request.signal.aborted) {
            return buildProxyErrorResponse(service, CLIENT_CLOSED_REQUEST_STATUS, 'client_closed_request', 'Client closed the request before the upstream response completed.', {
                retryable: true,
                upstreamAborted: true,
            });
        }

        const message = error instanceof Error && error.message ? error.message : 'Failed to reach OpenAI endpoint.';
        return buildProxyErrorResponse(service, 502, 'upstream_unreachable', message, {
            retryable: true,
            upstreamAborted: false,
        });
    } finally {
        upstreamAbort.cleanup();
    }
}
