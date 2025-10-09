'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';

export async function POST(request: NextRequest) {
    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const storyId = Number(body?.storyId);
    const orderNumber = Number(body?.orderNumber);

    if (!Number.isFinite(storyId)) {
        return NextResponse.json({ error: 'storyId fehlt oder ist ungültig' }, { status: 400 });
    }
    if (!Number.isFinite(orderNumber)) {
        return NextResponse.json({ error: 'orderNumber fehlt oder ist ungültig' }, { status: 400 });
    }

    // Allow empty strings but ensure fields exist
    const instructionText = typeof body?.instructionText === 'string' ? body.instructionText : '';
    const talkToAssistantExpectedResult = typeof body?.talkToAssistantExpectedResult === 'string' ? body.talkToAssistantExpectedResult : '';
    const successText = typeof body?.successText === 'string' ? body.successText : '';
    const helpText = typeof body?.helpText === 'string' ? body.helpText : '';
    const errorText = typeof body?.errorText === 'string' ? body.errorText : '';

    try {
        const created = await MyPrismaClient().storyItem.create({
            data: {
                storyId,
                orderNumber,
                instructionText,
                talkToAssistantExpectedResult,
                successText,
                helpText,
                errorText,
            },
        });
        return NextResponse.json(created, { status: 201 });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Erstellen';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
