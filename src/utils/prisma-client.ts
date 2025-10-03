import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { MiddlewareServerRequest, AnalysesDataResponse } from '@/types';

const prisma = new PrismaClient();

export async function InsetIntoDataBaseGetToken(data: MiddlewareServerRequest, analysesData: AnalysesDataResponse, imageBase64String: any) {
    const token = uuidv4();
    const imageBuffer = Buffer.from(imageBase64String, 'base64');
    const mood = parseFloat(analysesData?.mood?.toFixed(4)) || 0.0;
    const perspective = parseFloat(analysesData?.perspective?.toFixed(4)) || 0.0;
    const creator = data.creator || 'undefined';
    const canvasId = data.canvasId || 'undefined';
    const fuelsId = data.fuelsId || 'undefined';
    const playerNetId = data.playerNetId || 'undefined';

    const newImage = await MyPrismaClient().image.create({
        data: {
            token: token,
            prompt: data.prompt,
            negativePrompt: data.negativePrompt,
            stylePrompt: data.stylePrompt,
            negativeStylePrompt: data.negativeStylePrompt,
            spokenText: data.spokenText,
            finalPrompt: data.finalPrompt,
            finalNegativePrompt: data.finalNegativePrompt,
            imageBase64Bytes: imageBuffer,
            mood: mood,
            perspective: perspective,
            creator: creator,
            fuelsId: fuelsId,
            canvasId: canvasId,
            playerNetId: playerNetId,
        },
    });

    if (newImage) return token;
    return null;
}

export default function MyPrismaClient() {
    return prisma;
}
