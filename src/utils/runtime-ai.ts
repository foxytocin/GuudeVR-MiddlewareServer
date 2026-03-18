export const DEFAULT_OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
export const DEFAULT_OPENAI_MODEL = 'gpt-4o';

export type RuntimeAiConfig = {
    stableDiffusionServer: string | null;
    stableDiffusionBasicAuth: string | null;
    openAIEndpoint: string;
    openAIModel: string;
    openAIApiKey: string | null;
};

const trimTrailingSlashes = (value: string) => value.replace(/\/+$/g, '');

export function getDefaultRuntimeAiConfig(): RuntimeAiConfig {
    return {
        stableDiffusionServer: process.env.STABLE_DIFFUSION_SERVER || null,
        stableDiffusionBasicAuth: process.env.STABLE_DIFFUSION_BASIC_AUTH || process.env.STABLE_DIFFUSION_LOGIN || null,
        openAIEndpoint: process.env.OPENAI_ENDPOINT || DEFAULT_OPENAI_ENDPOINT,
        openAIModel: process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL,
        openAIApiKey: process.env.OPENAI_API_KEY || null,
    };
}

export function resolveOpenAIBaseUrl(endpoint?: string | null): string {
    const rawValue = endpoint?.trim() || DEFAULT_OPENAI_ENDPOINT;

    try {
        const url = new URL(rawValue);
        const trimmedPath = trimTrailingSlashes(url.pathname);

        if (trimmedPath.endsWith('/chat/completions')) {
            url.pathname = trimmedPath.slice(0, -'/chat/completions'.length) || '/';
            return trimTrailingSlashes(url.toString());
        }

        const v1Index = trimmedPath.indexOf('/v1/');
        if (v1Index >= 0) {
            url.pathname = trimmedPath.slice(0, v1Index + 3) || '/v1';
            return trimTrailingSlashes(url.toString());
        }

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

export function buildStableDiffusionTxt2ImgUrl(server: string | null | undefined): string | null {
    if (!server) return null;

    const trimmed = server.trim();
    if (!trimmed) return null;
    if (trimmed.endsWith('/sdapi/v1/txt2img')) return trimmed;

    return `${trimTrailingSlashes(trimmed)}/sdapi/v1/txt2img`;
}
