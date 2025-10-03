import { NextResponse, NextRequest } from 'next/server';
import StableDiffusion from '@/actions/stable-diffusion';
import { SentimentAnalysis } from '@/utils/spacy';
import { MiddlewareServerRequest } from '@/types';
import { ProcessNegativePromptText } from '@/actions/prompt-manager';
import { InsetIntoDataBaseGetToken } from '@/utils/prisma-client';

export async function POST(request: NextRequest) {
    const data: MiddlewareServerRequest = await request.json();

    data.finalPrompt = data.stylePrompt.replace('{prompt}', data.prompt) || data.prompt;

    // add default negative prompt if no negative style prmpt is provided
    if (data.negativeStylePrompt == '') data.finalNegativePrompt = ProcessNegativePromptText(data.negativePrompt);
    if (data.negativeStylePrompt != '') data.finalNegativePrompt = data.negativeStylePrompt;

    data.negativePrompt = data.finalNegativePrompt;

    const analysesData = SentimentAnalysis(data.spokenText, data.language);
    const imageBase64String = StableDiffusion(data);

    const result = await Promise.all([analysesData, imageBase64String]);

    const imageToken = await InsetIntoDataBaseGetToken(data, result[0], result[1]);

    if (!imageToken) {
        return NextResponse.json({ status: 'something went wrong' });
    } else {
        return NextResponse.json({ token: imageToken });
    }
}
