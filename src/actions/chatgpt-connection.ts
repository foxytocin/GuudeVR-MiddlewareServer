'use server';

import axios from 'axios';

export async function getAnswerFromChatGPT(data: any): Promise<any> {
    const OPEN_AI_KEY = process.env.OPENAI_API_KEY;
    const OPEN_AI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

    const prompt = data?.prompt;
    const content = data?.content || 'Hello, I am a helpful assistant.';

    const response = await axios.post(
        OPEN_AI_ENDPOINT,
        {
            model: data?.model || 'gpt-4o',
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
                Authorization: `Bearer ${OPEN_AI_KEY}`,
            },
        }
    );

    return response.data;
}
