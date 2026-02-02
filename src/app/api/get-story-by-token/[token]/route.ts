export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextResponse, NextRequest } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import { getStoryByToken } from '@/actions/prisma-lesson-handler';

export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
    noStore();
    const { token } = await params;

    try {
        const story = await getStoryByToken(token);

        if (!story) return NextResponse.json({ error: 'No story data found for token ' + token });

        return NextResponse.json(story);
    } catch (err) {
        return NextResponse.json({ error: 'No lesson data found for id ' + token });
    }
}
