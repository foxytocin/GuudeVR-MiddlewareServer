import { proxyOpenAIRequest } from '@/utils/openai-proxy';

function handle(request: Request) {
    return proxyOpenAIRequest(request, {
        defaultPath: '/audio/speech',
        service: 'tts',
    });
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
