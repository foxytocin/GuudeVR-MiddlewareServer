'use server';

import { NextResponse, NextRequest } from 'next/server';
import { getStoryByToken } from '@/actions/prisma-lesson-handler';

export async function GET(request: NextRequest, { params }: { params: { token: string } }) {
    const token = params.token;

    try {
        const story = await getStoryByToken(token);

        if (!story) return NextResponse.json({ error: 'No story data found for token ' + token });

        return NextResponse.json(story);
    } catch (err) {
        return NextResponse.json({ error: 'No lesson data found for id ' + token });
    }
}
