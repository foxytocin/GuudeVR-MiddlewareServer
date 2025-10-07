import MyPrismaClient from '@/utils/prisma-client';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: { token: string } }) {
    const token = params.token;

    try {
        const image = await MyPrismaClient().image.findUnique({
            where: {
                token: token.toString(),
            },
        });

        if (!image) return NextResponse.json({ Message: 'Token not found' });

        const imageResponse = {
            id: image.id,
            token: image.token,
            imageBase64: image.imageBase64Bytes.toString('base64'),
            prompt: image.prompt,
            negativePrompt: image.negativePrompt,
            stylePrompt: image.stylePrompt,
            negativeStylePrompt: image.negativeStylePrompt,
            spokenText: image.spokenText,
            finalPrompt: image.finalPrompt,
            finalNegativePrompt: image.finalNegativePrompt,
            mood: image.mood,
            perspective: image.perspective,
            createdAt: image.createdAt,
            updatedAt: image.updatedAt,
            creator: image.creator,
            playerNetId: image.playerNetId,
            fuelsId: image.fuelsId,
            canvasId: image.canvasId,
            visionDescription: image.visionDescription,
        };

        return NextResponse.json(imageResponse);
    } catch (err: any) {
        return NextResponse.json({ statusCode: 500, message: err.message });
    }
}
