'use server';

import { NextResponse, NextRequest } from 'next/server';
import { addImageToLesson } from '@/actions/prisma-lesson-handler';

export type ImageToLessonDataEntry = {
    lessonId: number;
    imageId: number;
};

export async function POST(request: NextRequest) {
    const data: ImageToLessonDataEntry = await request.json();

    try {
        const updated = await addImageToLesson(data.lessonId, data.imageId);

        if (!updated) return NextResponse.json({ error: 'Error updating image / lesson data' });

        return NextResponse.json(updated);
    } catch (err) {
        return NextResponse.json({ error: 'Error updating image / lesson data' });
    }
}
