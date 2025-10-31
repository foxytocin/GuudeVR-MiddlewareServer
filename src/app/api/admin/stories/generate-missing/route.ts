export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { generateImageForStory } from '@/actions/story-image';

export async function POST(request: NextRequest) {
    noStore();
    const isAdmin = await isLoggedInAsAdmin();
    if (!isAdmin) {
        return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 });
    }

    let body: any = {};
    try {
        body = await request.json();
    } catch {
        body = {};
    }

    const limit = Number(body?.limit);
    const formatRaw = body?.fmt ?? body?.targetFormat ?? body?.options?.fmt ?? body?.options?.targetFormat;
    const overrides = {
        size: body?.size ?? body?.options?.size,
        quality: body?.quality ?? body?.options?.quality,
        style: body?.style ?? body?.options?.style,
        model: body?.model ?? body?.options?.model,
        targetFormat: typeof formatRaw === 'string' ? (formatRaw.toLowerCase() === 'jpg' ? 'jpeg' : formatRaw) : undefined,
        qualityValue: body?.qualityValue ?? body?.options?.qualityValue ?? body?.q,
        maxEdge: body?.max ?? body?.maxEdge ?? body?.options?.maxEdge,
    };

    const storyIds = await MyPrismaClient().story.findMany({
        // Prisma type definitions currently miss the `logoImageId` scalar, so cast to any.
        where: { logoImageId: null } as any,
        select: { id: true },
        orderBy: { createdAt: 'desc' },
    });

    const targets = Number.isFinite(limit) && limit > 0 ? storyIds.slice(0, limit) : storyIds;

    const summary = {
        processed: targets.length,
        successes: 0,
        failed: 0,
        errors: [] as { id: number; message: string }[],
    };

    for (const entry of targets) {
        try {
            await generateImageForStory(entry.id, overrides);
            summary.successes += 1;
        } catch (error) {
            summary.failed += 1;
            const message = error instanceof Error ? error.message : 'Unbekannter Fehler';
            if (summary.errors.length < 5) {
                summary.errors.push({ id: entry.id, message });
            }
        }
    }

    return NextResponse.json(summary);
}
