'use server';

import MyPrismaClient from '@/utils/prisma-client';

export async function deleteImage(token: string) {
    try {
        await MyPrismaClient().image.delete({ where: { token: token } });
        return 1;
    } catch (error) {
        return null;
    }
}

export async function updateImageInformation(token: string, visionDescription: string) {
    try {
        await MyPrismaClient().image.update({
            where: { token: token },
            data: {
                visionDescription: visionDescription,
            },
        });
        return 1;
    } catch (error) {
        return null;
    }
}

export async function fetchImages(page: number, limit: number): Promise<any> {
    try {
        const images = await MyPrismaClient().image.findMany({
            skip: page * limit,
            take: limit,
            orderBy: { id: 'desc' },
        });

        const response: any = [];
        images.forEach((image: any) => {
            response.push({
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
            });
        });
        return response;
    } catch (error) {
        return null;
    }
}
