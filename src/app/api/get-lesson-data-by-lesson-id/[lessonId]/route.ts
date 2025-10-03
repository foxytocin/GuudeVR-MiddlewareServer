'use server';

import { NextResponse, NextRequest } from 'next/server';
import { getImageTokensFromSession } from '@/actions/prisma-lesson-handler';

export async function GET(request: NextRequest, { params }: { params: { lessonId: string } }) {
    const lessonId = params.lessonId;

    try {
        const imageTokens = await getImageTokensFromSession(parseInt(lessonId));

        if (!imageTokens) return NextResponse.json({ error: 'No lesson data found for id ' + lessonId });

        return NextResponse.json(imageTokens);
    } catch (err) {
        return NextResponse.json({ error: 'No lesson data found for id ' + lessonId });
    }
}
