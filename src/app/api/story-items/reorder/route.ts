'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';

export async function PUT(request: NextRequest) {
    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const storyId = Number(body?.storyId);
    const orderedIdsRaw = Array.isArray(body?.orderedIds)
        ? (body.orderedIds as Array<number | string>)
        : null;

    if (!Number.isFinite(storyId)) {
        return NextResponse.json({ error: 'storyId fehlt oder ist ungültig' }, { status: 400 });
    }

    if (!orderedIdsRaw || orderedIdsRaw.length === 0) {
        return NextResponse.json({ error: 'orderedIds fehlt oder ist leer' }, { status: 400 });
    }

    const orderedIds: number[] = orderedIdsRaw.map((id) => Number(id));
    if (orderedIds.some((id: number) => !Number.isFinite(id))) {
        return NextResponse.json({ error: 'orderedIds enthält ungültige Werte' }, { status: 400 });
    }

    const uniqueIds = new Set(orderedIds);
    if (uniqueIds.size !== orderedIds.length) {
        return NextResponse.json({ error: 'orderedIds darf keine Duplikate enthalten' }, { status: 400 });
    }

    try {
        const prisma = MyPrismaClient();
        const existingItems = await prisma.storyItem.findMany({
            where: { storyId },
            select: { id: true },
        });

        if (existingItems.length === 0) {
            return NextResponse.json({ error: 'Keine Story-Items für diese Story gefunden' }, { status: 404 });
        }

        const existingIds = new Set(existingItems.map((item) => item.id));
        if (orderedIds.length !== existingItems.length || orderedIds.some((id) => !existingIds.has(id))) {
            return NextResponse.json({ error: 'orderedIds stimmen nicht mit den Story-Items überein' }, { status: 400 });
        }

        await prisma.$transaction(
            orderedIds.map((id, index) =>
                prisma.storyItem.update({
                    where: { id },
                    data: { orderNumber: index + 1 },
                })
            )
        );

        return NextResponse.json({ success: true });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Aktualisieren der Reihenfolge';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
