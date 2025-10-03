import { updateImageInformation } from '@/actions/prisma-image-handler';
import MyPrismaClient from '@/utils/prisma-client';
import axios from 'axios';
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

        // retrieve the vision description if it exists
        if (image.visionDescription) return NextResponse.json(image.visionDescription);

        // request vision description from OpenAI
        const OPEN_AI_KEY = process.env.OPENAI_API_KEY;
        const OPEN_AI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

        const base64_image = image.imageBase64Bytes.toString('base64');

        const response = await axios.post(
            OPEN_AI_ENDPOINT,
            {
                model: 'gpt-4o',
                messages: [
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'text',
                                text: "What's in this image?",
                            },
                            {
                                type: 'image_url',
                                image_url: {
                                    url: `data:image/jpeg;base64,${base64_image}`,
                                },
                            },
                        ],
                    },
                ],
                max_tokens: 300,
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${OPEN_AI_KEY}`,
                },
            }
        );

        var visionDescription = response?.data?.choices[0]?.message?.content;

        await updateImageInformation(token, visionDescription);

        return NextResponse.json(visionDescription);
    } catch (err: any) {
        return NextResponse.json({ statusCode: 500, message: err.message });
    }
}
