'use server';

import { NextResponse, NextRequest } from 'next/server';
import { getAllLessonIDs } from '@/actions/prisma-lesson-handler';

export async function GET(request: NextRequest) {
    try {
        const lessonIds = await getAllLessonIDs();

        if (!lessonIds) return NextResponse.json({ error: 'Error getting lesson Ids' });

        return NextResponse.json(lessonIds);
    } catch (err) {
        return NextResponse.json({ error: 'Error getting lesson Ids' });
    }
}
