import 'server-only';

import axios from 'axios';
import { getRuntimeAiConfig } from '@/actions/app-config';
import { buildOpenAIUrl } from '@/utils/runtime-ai';

export async function generateOpenAIImageBase64(prompt: string, opts?: { size?: '256x256'|'512x512'|'1024x1024'; quality?: 'standard'|'hd'; style?: 'vivid'|'natural'; model?: string }): Promise<string> {
    const { openAIEndpoint } = await getRuntimeAiConfig();
    const openAIApiKey = process.env.OPENAI_API_KEY || null;
    if (!openAIApiKey) throw new Error('OPENAI_API_KEY not configured');
    const OPENAI_ORG = process.env.OPENAI_ORG_ID || process.env.OPENAI_ORGANIZATION_ID;

    // Defensive: trim and clamp overly long prompts
    const safePrompt = String(prompt ?? '').trim().slice(0, 1200);
    if (!safePrompt) throw new Error('Empty prompt for image generation');

    const size = opts?.size ?? '1024x1024';
    const quality = opts?.quality ?? 'standard';
    const style = opts?.style ?? 'vivid';
    const model = opts?.model ?? process.env.OPENAI_IMAGES_MODEL ?? 'gpt-image-1';

    const endpoint = buildOpenAIUrl(openAIEndpoint, '/images/generations');

    try {
        const res = await axios.post(
            endpoint,
            {
                model,
                prompt: safePrompt,
                size,
                quality,
                style,
                n: 1,
                response_format: 'b64_json',
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${openAIApiKey}`,
                    ...(OPENAI_ORG ? { 'OpenAI-Organization': OPENAI_ORG } : {}),
                },
                timeout: 120000,
                validateStatus: () => true,
            }
        );

        if (res.status < 200 || res.status >= 300) {
            const apiErr = (res.data && (res.data.error?.message || res.data.error)) || `HTTP ${res.status}`;
            throw new Error(String(apiErr));
        }

        const b64 = res?.data?.data?.[0]?.b64_json as string | undefined;
        if (!b64) {
            throw new Error('No image data returned from OpenAI');
        }
        return b64;
    } catch (err: any) {
        const msg = err?.response?.data?.error?.message || err?.message || 'OpenAI image generation failed';
        throw new Error(msg);
    }
}
