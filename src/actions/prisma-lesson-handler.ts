import 'server-only';

import MyPrismaClient from '@/utils/prisma-client';
import type { StoryListEntry, StoryListEntryWithImage } from '@/types';
import { Story, StoryBranchPath } from '@prisma/client';

export async function getStoryByToken(token: string): Promise<Story | null> {
    try {
        const story = await MyPrismaClient().story.findUnique({
            where: { token },
            include: {
                user: { select: { id: true } },
                storyItems: {
                    where: { branchPath: StoryBranchPath.MAIN, branchParentId: null },
                    orderBy: { orderNumber: 'asc' },
                    include: {
                        branchChildren: { orderBy: { orderNumber: 'asc' }, include: { branchChildren: { orderBy: { orderNumber: 'asc' } } } },
                    },
                },
                ruleSet: true,
            },
        });
        if (story) return story as any;
        return null;
    } catch (error) {
        try {
            const story = await MyPrismaClient().story.findUnique({
                where: { token },
                include: {
                    user: { select: { id: true } },
                    storyItems: {
                        where: { branchPath: StoryBranchPath.MAIN, branchParentId: null },
                        orderBy: { orderNumber: 'asc' },
                        include: {
                            branchChildren: { orderBy: { orderNumber: 'asc' } },
                        },
                    },
                    ruleSet: true,
                },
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
                logoImageId: true,
                environmentImageId: true,
            },
        } as any);
        if (!stories) return null;
        return stories.map((story: any) => ({
            id: story.id,
            createdAt: story.createdAt,
            updatedAt: story.updatedAt,
            token: story.token,
            title: story.title,
            subtitle: story.subtitle,
            onboardingRequired: story.onboardingRequired,
            description: story.description,
            hasImage: !!story.logoImageId,
            hasEnvironment: !!(story as any).environmentImageId,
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
                hasEnvironment: false,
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
                logoImageId: true,
            },
        } as any);
        if (stories) {
            return stories.map((s: any) => ({
                id: s.id,
                createdAt: s.createdAt,
                updatedAt: s.updatedAt,
                token: s.token,
                title: s.title,
                subtitle: s.subtitle,
                onboardingRequired: s.onboardingRequired,
                description: s.description,
                hasImage: !!s.logoImageId,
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
