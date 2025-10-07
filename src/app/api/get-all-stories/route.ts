'use server';

import { NextResponse, NextRequest } from 'next/server';
import { getAllStories } from '@/actions/prisma-lesson-handler';

export async function GET(request: NextRequest) {
    try {
        const stories = await getAllStories();

        if (!stories) return NextResponse.json({ error: 'No stories found' });

        return NextResponse.json(stories);
    } catch (err) {
        return NextResponse.json({ error: 'No lesson data found for id ' });
    }
}
