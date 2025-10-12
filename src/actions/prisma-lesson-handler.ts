'use server';

import MyPrismaClient from '@/utils/prisma-client';
import type { StoryListEntry } from '@/types';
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

export async function getAllStories(): Promise<StoryListEntry[] | null> {
    try {
        const stories = await MyPrismaClient().story.findMany({
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                createdAt: true,
                updatedAt: true,
                token: true,
                title: true,
                subtitle: true,
                onboardingRequired: true,
                description: true,
                imageMimeType: true,
            },
        });
        if (stories) return stories;
        return null;
    } catch (error) {
        return null;
    }
}
