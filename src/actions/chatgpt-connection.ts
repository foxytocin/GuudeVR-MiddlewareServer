'use server';

import axios from 'axios';
import { getRuntimeAiConfig } from './app-config';
import { resolveRuntimeServiceConfig } from '@/utils/runtime-ai';
import { requireSessionUser } from '@/utils/permissions';

export async function getAnswerFromChatGPT(data: any): Promise<any> {
    await requireSessionUser();

    const runtimeConfig = await getRuntimeAiConfig();
    const { endpoint, apiKey, credentialName } = resolveRuntimeServiceConfig(runtimeConfig, 'chat');
    if (!apiKey) {
        throw new Error(`${credentialName} API key not configured`);
    }

    const prompt = data?.prompt;
    const content = data?.content || 'Hello, I am a helpful assistant.';

    const response = await axios.post(
        endpoint,
        {
            model: data?.model || runtimeConfig.openWebUIModel,
            temperature: data?.temperature ?? 0.7,
            messages: [
                {
                    role: 'system',
                    content: content,
                },
                {
                    role: 'user',
                    content: prompt,
                },
            ],
        },
        {
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            }
        }
    );

    return response.data;
}
