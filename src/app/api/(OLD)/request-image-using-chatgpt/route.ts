'use server';

import { NextResponse, NextRequest } from 'next/server';
import { ChatGPTDataRequest, MiddlewareServerRequest } from '@/types';
import axios from 'axios';
import requestOnlyImage from '@/actions/request-only-image';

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

// used only directly by webinterface without: request only provides an string as input
export async function POST(request: NextRequest) {
    const gptRequest: ChatGPTDataRequest = await request.json();

    try {
        const gptResponse = await getAnswerFromChatGPT(gptRequest);
        const textAnswer = gptResponse?.data?.choices[0].message.content || 'Answer was empty';

        const data: MiddlewareServerRequest = {
            language: 'German',
            creator: 'Web',
            canvasId: 'undefined',
            playerNetId: 'undefined',
            fuelsId: 'APIAPI',
            prompt: textAnswer,
            spokenText: textAnswer,
            negativePrompt: '',
            stylePrompt: '',
            negativeStylePrompt: '',
            finalPrompt: '',
            finalNegativePrompt: '',
        };

        const image = await requestOnlyImage(data);
        if (!image) return NextResponse.json({ error: 'Error getting answer from GPT-3' });

        return NextResponse.json(image);
    } catch (err) {
        return NextResponse.json({ error: 'Error getting answer from GPT-3' });
    }
}
