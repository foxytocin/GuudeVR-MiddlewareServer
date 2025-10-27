'use server';

import MyPrismaClient from '@/utils/prisma-client';
import type { StoryListEntry, StoryListEntryWithImage } from '@/types';
import { Story } from '@prisma/client';

export async function getStoryByToken(token: string): Promise<Story | null> {
    try {
        const story = await MyPrismaClient().story.findUnique({
            where: { token },
            include: { storyItems: true, _count: { select: { images: true } } },
        });
        if (story) return story;
        return null;
    } catch (error) {
        // Fallback for environments where DB schema migration (images relation) is not yet applied
        try {
            const story = await MyPrismaClient().story.findUnique({
                where: { token },
                include: { storyItems: true },
            });
            return story ?? null;
        } catch {
            return null;
        }
    }
}

export async function getAllStoriesWithImageFlag(): Promise<StoryListEntryWithImage[] | null> {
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
                _count: { select: { images: true } },
            },
        });
        if (!stories) return null;
        return stories.map((story) => ({
            id: story.id,
            createdAt: story.createdAt,
            updatedAt: story.updatedAt,
            token: story.token,
            title: story.title,
            subtitle: story.subtitle,
            onboardingRequired: story.onboardingRequired,
            description: story.description,
            hasImage: (story._count?.images || 0) > 0,
        }));
    } catch (error) {
        // Fallback without images relation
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
                },
            });
            if (!stories) return null;
            return stories.map((s) => ({
                id: s.id,
                createdAt: s.createdAt,
                updatedAt: s.updatedAt,
                token: s.token,
                title: s.title,
                subtitle: s.subtitle,
                onboardingRequired: s.onboardingRequired,
                description: s.description,
                hasImage: false,
            }));
        } catch {
            return null;
        }
    }
}

// loads story-data without image-data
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
                _count: { select: { images: true } },
            },
        });
        if (stories) {
            return stories.map((s) => ({
                id: s.id,
                createdAt: s.createdAt,
                updatedAt: s.updatedAt,
                token: s.token,
                title: s.title,
                subtitle: s.subtitle,
                onboardingRequired: s.onboardingRequired,
                description: s.description,
                hasImage: (s._count?.images || 0) > 0,
            }));
        }
        return null;
    } catch (error) {
        // Fallback without images relation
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
                },
            });
            if (stories) return stories as any;
            return null;
        } catch {
            return null;
        }
    }
}
