'use server';

import axios from 'axios';
import { getRuntimeAiConfig } from './app-config';

export async function getAnswerFromChatGPT(data: any): Promise<any> {
    const { openAIApiKey, openAIEndpoint, openAIModel } = await getRuntimeAiConfig();
    if (!openAIApiKey) {
        throw new Error('OPENAI_API_KEY not configured');
    }

    const prompt = data?.prompt;
    const content = data?.content || 'Hello, I am a helpful assistant.';

    const response = await axios.post(
        openAIEndpoint,
        {
            model: data?.model || openAIModel,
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
                Authorization: `Bearer ${openAIApiKey}`,
            }
        }
    );

    return response.data;
}
