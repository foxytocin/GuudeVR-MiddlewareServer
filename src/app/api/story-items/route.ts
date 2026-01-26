'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { StoryBranchPath } from '@prisma/client';
import { ensureStoryEditorByStoryId } from '@/utils/permissions';

export async function POST(request: NextRequest) {
    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const storyId = Number(body?.storyId);
    const orderNumber = Number(body?.orderNumber);
    const branchParentIdRaw = body?.branchParentId;
    const branchParentId = branchParentIdRaw === null || branchParentIdRaw === undefined ? null : Number(branchParentIdRaw);
    const branchPathRaw = typeof body?.branchPath === 'string' ? body.branchPath : undefined;
    const isBranchingPoint = Boolean(body?.isBranchingPoint);

    if (!Number.isFinite(storyId)) {
        return NextResponse.json({ error: 'storyId fehlt oder ist ungültig' }, { status: 400 });
    }
    if (!Number.isFinite(orderNumber)) {
        return NextResponse.json({ error: 'orderNumber fehlt oder ist ungültig' }, { status: 400 });
    }
    if (branchParentId !== null && !Number.isFinite(branchParentId)) {
        return NextResponse.json({ error: 'branchParentId ist ungültig' }, { status: 400 });
    }

    const guard = await ensureStoryEditorByStoryId(storyId);
    if ('response' in guard) return guard.response;

    let branchPath: StoryBranchPath = StoryBranchPath.MAIN;
    if (branchParentId !== null) {
        if (branchPathRaw === 'A') branchPath = StoryBranchPath.A;
        else if (branchPathRaw === 'B') branchPath = StoryBranchPath.B;
        else return NextResponse.json({ error: 'branchPath muss A oder B sein, wenn branchParentId gesetzt ist' }, { status: 400 });
    }

    // Allow empty strings but ensure fields exist
    const instructionText = typeof body?.instructionText === 'string' ? body.instructionText : '';
    const talkToAssistantExpectedResult = typeof body?.talkToAssistantExpectedResult === 'string' ? body.talkToAssistantExpectedResult : '';
    const successText = typeof body?.successText === 'string' ? body.successText : '';
    const helpText = typeof body?.helpText === 'string' ? body.helpText : '';
    const errorText = typeof body?.errorText === 'string' ? body.errorText : '';
    const allowSmalltalk = typeof body?.allowSmalltalk === 'boolean' ? body.allowSmalltalk : false;
    const decisionExpectedResultA = typeof body?.decisionExpectedResultA === 'string' ? body.decisionExpectedResultA : null;
    const decisionExpectedResultB = typeof body?.decisionExpectedResultB === 'string' ? body.decisionExpectedResultB : null;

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
                allowSmalltalk,
                branchParentId,
                branchPath,
                isBranchingPoint,
                decisionExpectedResultA,
                decisionExpectedResultB,
            },
        });
        return NextResponse.json(created, { status: 201 });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Erstellen';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
