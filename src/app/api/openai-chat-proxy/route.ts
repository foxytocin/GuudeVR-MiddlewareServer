import { proxyOpenAIRequest } from '@/utils/openai-proxy';

function handle(request: Request) {
    return proxyOpenAIRequest(request, {
        defaultPath: '/chat/completions',
        service: 'chat',
        legacyChatTransform: true,
    });
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
