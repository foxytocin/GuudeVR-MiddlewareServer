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

const BLOCKED_FORWARD_HEADERS = new Set(['authorization', 'host', 'content-length', 'connection']);
const BLOCKED_RESPONSE_HEADERS = new Set(['content-length', 'connection', 'transfer-encoding', 'content-encoding']);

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

async function buildBody(request: Request, targetUrl: URL, defaultModel: string, legacyChatTransform: boolean) {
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
            return { error: NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 }) };
        }
        return { body: rawBuffer, contentType };
    }

    if (!isJsonObject(parsedBody)) {
        if (legacyChatTransform) {
            return { error: NextResponse.json({ error: 'JSON body must be an object.' }, { status: 400 }) };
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

export async function proxyOpenAIRequest(request: Request, options: ProxyOptions = {}) {
    const runtimeConfig = await getRuntimeAiConfig();
    const service = options.service || 'chat';
    const { endpoint: configuredEndpoint, apiKey, credentialProvider } = resolveRuntimeServiceConfig(runtimeConfig, service);

    if (!apiKey) {
        return NextResponse.json({ error: `${credentialProvider} api key is not configured.` }, { status: 500 });
    }

    const resolvedOptions = options.defaultPath && !options.explicitEndpoint ? { ...options, explicitEndpoint: configuredEndpoint } : options;
    const targetUrl = buildTargetUrl(request, runtimeConfig.openAIEndpoint, resolvedOptions);
    const forwardHeaders = buildForwardHeaders(request, apiKey);
    const bodyResult = await buildBody(request, targetUrl, service === 'chat' ? runtimeConfig.openWebUIModel : '', !!options.legacyChatTransform);

    if ('error' in bodyResult) return bodyResult.error;
    if (bodyResult.contentType) {
        forwardHeaders.set('content-type', bodyResult.contentType);
    }

    try {
        const upstreamResponse = await fetch(targetUrl, {
            method: request.method,
            headers: forwardHeaders,
            body: bodyResult.body,
        });

        const responseHeaders = new Headers();
        upstreamResponse.headers.forEach((value, key) => {
            if (BLOCKED_RESPONSE_HEADERS.has(key.toLowerCase())) return;
            responseHeaders.set(key, value);
        });

        return new NextResponse(upstreamResponse.body, {
            status: upstreamResponse.status,
            headers: responseHeaders,
        });
    } catch {
        return NextResponse.json({ error: 'Failed to reach OpenAI endpoint.' }, { status: 502 });
    }
}
