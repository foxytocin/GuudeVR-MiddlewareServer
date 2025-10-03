'use server';

import { NextResponse } from 'next/server';
import { ChatGPTDataRequest } from '@/types';
import axios from 'axios';

async function getAnswerFromChatGPT(data: any) {
    const OPEN_AI_KEY = process.env.OPENAI_API_KEY;
    const OPEN_AI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

    const prompt = data?.prompt;
    const content = data?.content || 'Hello, I am a helpful assistant.';

    const response = await axios.post(
        OPEN_AI_ENDPOINT,
        {
            model: 'gpt-4o',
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

    return response;
}

export async function POST(request: Request) {
    const data: ChatGPTDataRequest = await request.json();

    try {
        const answer = await getAnswerFromChatGPT(data);
        const textAnswer = answer?.data?.choices[0].message.content || 'Answer was empty';

        return NextResponse.json(textAnswer);
    } catch (err) {
        return NextResponse.json({ error: 'Error getting answer from GPT-3' });
    }
}
