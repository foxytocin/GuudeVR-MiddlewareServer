export const DEFAULT_OPENAI_ENDPOINT = 'https://api.openai.com/v1';
export const DEFAULT_OPENWEBUI_MODEL = 'gpt-4o';
export const DEFAULT_CREDENTIAL_PROVIDER = 'openai';

export type AiCredentialProvider = 'openai' | 'openwebui';

export type RuntimeAiConfig = {
    stableDiffusionServer: string | null;
    stableDiffusionBasicAuth: string | null;
    openAIEndpoint: string;
    openAIChatEndpoint: string;
    openAIChatCredentialProvider: AiCredentialProvider;
    openAITtsEndpoint: string;
    openAITtsCredentialProvider: AiCredentialProvider;
    openAITranscriptionEndpoint: string;
    openAITranscriptionCredentialProvider: AiCredentialProvider;
    openWebUIModel: string;
    openAIApiKey: string | null;
    openWebUIApiKey: string | null;
};

export type RuntimeServiceConfig = {
    endpoint: string;
    credentialProvider: AiCredentialProvider;
    apiKey: string | null;
};

const trimTrailingSlashes = (value: string) => value.replace(/\/+$/g, '');
const KNOWN_OPENAI_SUFFIXES = ['/chat/completions', '/audio/speech', '/audio/transcriptions', '/images/generations', '/models'];

function normalizeExplicitEndpoint(endpoint?: string | null): string | null {
    const trimmed = endpoint?.trim();
    if (!trimmed) return null;
    return trimTrailingSlashes(trimmed);
}

export function normalizeCredentialProvider(value?: string | null): AiCredentialProvider {
    return value?.trim().toLowerCase() === 'openwebui' ? 'openwebui' : 'openai';
}

export function getDefaultRuntimeAiConfig(): RuntimeAiConfig {
    const openAIEndpoint = resolveOpenAIBaseUrl(process.env.OPENAI_ENDPOINT || DEFAULT_OPENAI_ENDPOINT);
    const openAIChatCredentialProvider = normalizeCredentialProvider(process.env.OPENAI_CHAT_CREDENTIAL_PROVIDER);
    const openAITtsCredentialProvider = normalizeCredentialProvider(process.env.OPENAI_TTS_CREDENTIAL_PROVIDER);
    const openAITranscriptionCredentialProvider = normalizeCredentialProvider(process.env.OPENAI_TRANSCRIPTION_CREDENTIAL_PROVIDER);

    return {
        stableDiffusionServer: process.env.STABLE_DIFFUSION_SERVER || null,
        stableDiffusionBasicAuth: process.env.STABLE_DIFFUSION_BASIC_AUTH || process.env.STABLE_DIFFUSION_LOGIN || null,
        openAIEndpoint,
        openAIChatEndpoint: normalizeExplicitEndpoint(process.env.OPENAI_CHAT_ENDPOINT) || buildOpenAIUrl(openAIEndpoint, '/chat/completions'),
        openAIChatCredentialProvider,
        openAITtsEndpoint: normalizeExplicitEndpoint(process.env.OPENAI_TTS_ENDPOINT) || buildOpenAIUrl(openAIEndpoint, '/audio/speech'),
        openAITtsCredentialProvider,
        openAITranscriptionEndpoint: normalizeExplicitEndpoint(process.env.OPENAI_TRANSCRIPTION_ENDPOINT) || buildOpenAIUrl(openAIEndpoint, '/audio/transcriptions'),
        openAITranscriptionCredentialProvider,
        openWebUIModel: process.env.OPENWEBUI_MODEL || process.env.OPENAI_MODEL || DEFAULT_OPENWEBUI_MODEL,
        openAIApiKey: process.env.OPENAI_API_KEY || null,
        openWebUIApiKey: process.env.OPENWEBUI_API_KEY || process.env.OPEN_WEBUI_API_KEY || null,
    };
}

export function resolveOpenAIBaseUrl(endpoint?: string | null): string {
    const rawValue = endpoint?.trim() || DEFAULT_OPENAI_ENDPOINT;

    try {
        const url = new URL(rawValue);
        const trimmedPath = trimTrailingSlashes(url.pathname);
        let normalizedPath = trimmedPath;

        for (const suffix of KNOWN_OPENAI_SUFFIXES) {
            if (normalizedPath.endsWith(suffix)) {
                normalizedPath = normalizedPath.slice(0, -suffix.length);
                break;
            }
        }

        const v1Index = normalizedPath.indexOf('/v1');
        if (v1Index >= 0) {
            normalizedPath = normalizedPath.slice(0, v1Index + 3);
        }

        if (!normalizedPath || normalizedPath === '/') {
            normalizedPath = url.hostname === 'api.openai.com' ? '/v1' : '';
        }

        url.pathname = normalizedPath || '/';
        url.search = '';
        url.hash = '';
        return trimTrailingSlashes(url.toString());
    } catch {
        return trimTrailingSlashes(rawValue);
    }
}

export function buildOpenAIUrl(endpoint: string | null | undefined, path: string): string {
    const baseUrl = resolveOpenAIBaseUrl(endpoint);
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${baseUrl}${normalizedPath}`;
}

export function resolveConfiguredOpenAIEndpoint(endpoint: string | null | undefined, fallbackBaseUrl: string | null | undefined, defaultPath: string): string {
    return normalizeExplicitEndpoint(endpoint) || buildOpenAIUrl(fallbackBaseUrl, defaultPath);
}

function getApiKeyForProvider(config: RuntimeAiConfig, provider: AiCredentialProvider): string | null {
    return provider === 'openwebui' ? config.openWebUIApiKey : config.openAIApiKey;
}

export function resolveRuntimeServiceConfig(config: RuntimeAiConfig, service: 'chat' | 'tts' | 'transcription'): RuntimeServiceConfig {
    if (service === 'chat') {
        return {
            endpoint: config.openAIChatEndpoint,
            credentialProvider: config.openAIChatCredentialProvider,
            apiKey: getApiKeyForProvider(config, config.openAIChatCredentialProvider),
        };
    }

    if (service === 'tts') {
        return {
            endpoint: config.openAITtsEndpoint,
            credentialProvider: config.openAITtsCredentialProvider,
            apiKey: getApiKeyForProvider(config, config.openAITtsCredentialProvider),
        };
    }

    return {
        endpoint: config.openAITranscriptionEndpoint,
        credentialProvider: config.openAITranscriptionCredentialProvider,
        apiKey: getApiKeyForProvider(config, config.openAITranscriptionCredentialProvider),
    };
}

export function buildStableDiffusionTxt2ImgUrl(server: string | null | undefined): string | null {
    if (!server) return null;

    const trimmed = server.trim();
    if (!trimmed) return null;
    if (trimmed.endsWith('/sdapi/v1/txt2img')) return trimmed;

    return `${trimTrailingSlashes(trimmed)}/sdapi/v1/txt2img`;
}
