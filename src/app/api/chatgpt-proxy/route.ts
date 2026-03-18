import { proxyOpenAIRequest } from '@/utils/openai-proxy';

export async function POST(request: Request) {
    return proxyOpenAIRequest(request, {
        defaultPath: '/chat/completions',
        legacyChatTransform: true,
    });
}
