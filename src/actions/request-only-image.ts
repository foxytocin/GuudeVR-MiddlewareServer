'use server';

import StableDiffusion from './stable-diffusion';
import { ProcessNegativePromptText } from '@/actions/prompt-manager';
import { MiddlewareServerRequest } from '@/types';

export default async function requestOnlyImage(data: MiddlewareServerRequest): Promise<any> {
    data.finalPrompt = data.stylePrompt.replace('{prompt}', data.prompt) || data.prompt;

    // add default negative prompt if no negative style prmpt is provided
    if (data.negativeStylePrompt == '') data.finalNegativePrompt = ProcessNegativePromptText(data.negativePrompt);
    if (data.negativeStylePrompt != '') data.finalNegativePrompt = data.negativeStylePrompt;

    data.negativePrompt = data.finalNegativePrompt;

    // const analysesData = SentimentAnalysis(data.spokenText, data.language);
    const imageBase64String = await StableDiffusion(data);

    const imageResponse = {
        imageBase64: imageBase64String,
        prompt: data.prompt,
        negativePrompt: data.negativePrompt,
        spokenText: data.spokenText,
        stylePrompt: data.stylePrompt,
        negativeStylePromt: data.finalNegativePrompt,
        finalPrompt: data.finalPrompt,
        finalNegativePrompt: data.finalNegativePrompt,
        mood: 0.0,
        perspective: 0.0,
        creator: data.creator,
        fuelsId: data.fuelsId,
        playerNetId: data.playerNetId,
        canvasId: data.canvasId,
    };

    if (!imageResponse) {
        return null;
    } else {
        return imageResponse;
    }
}
