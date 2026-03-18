import { proxyOpenAIRequest } from '@/utils/openai-proxy';

async function handle(request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
    const { path } = await params;
    return proxyOpenAIRequest(request, {
        pathSegments: path || [],
    });
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
