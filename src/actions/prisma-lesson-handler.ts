'use server';

import MyPrismaClient from '@/utils/prisma-client';
import { Story } from '@prisma/client';

export async function getStoryByToken(token: string): Promise<Story | null> {
    try {
        const story = await MyPrismaClient().story.findUnique({
            where: {
                token: token,
            },
            include: {
                storyItems: true,
            },
        });
        if (story) return story;
        return null;
    } catch (error) {
        return null;
    }
}

export async function getAllStories(): Promise<Story[] | null> {
    try {
        const stories = await MyPrismaClient().story.findMany({ orderBy: { createdAt: 'desc' } });
        if (stories) return stories;
        return null;
    } catch (error) {
        return null;
    }
}

// ################################################################

export type LessonDataEntry = {
    id?: number;
    lessonId: string;
    title: string;
    description: string;
    images: string[];
    createdAt: Date;
    updatedAt: Date;
};

export async function createNewLesson(lesson: Lesson): Promise<boolean> {
    // userId, name, description, lessonId, accessId

    try {
        const newData: any = {
            name: lesson.name,
            description: lesson.description,
            userId: parseInt(lesson.userId.toString()),
            lessonId: lesson.lessonId,
            accessId: parseInt(lesson.accessId.toString()) == -1 ? null : parseInt(lesson.accessId.toString()),
        };

        const newSession = await MyPrismaClient().lesson.create({
            data: newData,
        });

        if (newSession) return true;
        return false;
    } catch (error) {
        console.log(error);
        return false;
    }
}

export async function getLessonById(id: number): Promise<Lesson | null> {
    try {
        const lesson = await MyPrismaClient().lesson.findUnique({
            where: {
                id: id,
            },
        });

        if (lesson) return lesson;
        return null;
    } catch (error) {
        return null;
    }
}

export async function getImageTokensFromSession(lessonId: number): Promise<any[] | null> {
    try {
        const imageTokens = await MyPrismaClient().image.findMany({
            where: {
                lessonId: lessonId,
            },
            select: {
                token: true,
            },
        });

        if (imageTokens) return imageTokens.map((image) => image.token);
        return null;
    } catch (error) {
        return null;
    }
}

export async function addImageToLesson(lessonId: number, imageId: number): Promise<boolean> {
    try {
        const updated = await MyPrismaClient().image.update({
            where: {
                id: imageId,
            },
            data: {
                lessonId: lessonId,
            },
        });

        const allImagesFromLesseon = await MyPrismaClient().image.findMany({ where: { lessonId: lessonId }, orderBy: { createdAt: 'desc' } });
        if (allImagesFromLesseon.length === 21) {
            const deletedImage = await MyPrismaClient().image.delete({ where: { id: allImagesFromLesseon[6].id } });
            console.log('deleted oldes image with id: ' + deletedImage.id);
        }

        if (updated) return true;
        return null;
    } catch (error) {
        return null;
    }
}

export async function getAllLessonIDs(): Promise<Lesson[] | null> {
    try {
        const lessonIDs = await MyPrismaClient().lesson.findMany({});

        if (lessonIDs) return lessonIDs;
        return null;
    } catch (error) {
        return null;
    }
}
