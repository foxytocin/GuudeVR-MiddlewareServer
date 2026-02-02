'use server';

import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';
import { ensureStoryCreator } from '@/utils/permissions';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';

function generateToken(len = 6) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
}

export async function POST(request: NextRequest) {
    const creator = await ensureStoryCreator();
    if ('response' in creator) return creator.response;
    const { user } = creator;

    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const subtitle = typeof body?.subtitle === 'string' ? body.subtitle.trim() : '';
    const onboardingRequired = typeof body?.onboardingRequired === 'boolean' ? body.onboardingRequired : false;
    const description = typeof body?.description === 'string' ? body.description : undefined;
    const imageBase64Raw = typeof body?.imageBase64 === 'string' ? body.imageBase64 : undefined;
    const imageMimeType = typeof body?.imageMimeType === 'string' ? body.imageMimeType.trim() : undefined;
    const ruleSetId = Number.isFinite(Number(body?.ruleSetId)) ? Number(body.ruleSetId) : undefined;
    let token = typeof body?.token === 'string' ? body.token.trim().toUpperCase() : '';

    if (!title) {
        return NextResponse.json({ error: 'title ist erforderlich' }, { status: 400 });
    }
    if (!subtitle) {
        return NextResponse.json({ error: 'subtitle ist erforderlich' }, { status: 400 });
    }
    if (!token) token = generateToken(6);
    // Validierung: genau 6 Zeichen, A–Z/0–9
    const tokenValid = /^[A-Z0-9]{6}$/.test(token);
    if (!tokenValid) {
        return NextResponse.json({ error: 'Token muss genau 6 Zeichen (A–Z/0–9) haben' }, { status: 400 });
    }

    let imageBytes: Buffer | undefined;
    if (imageBase64Raw) {
        const cleaned = imageBase64Raw.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
        try {
            imageBytes = Buffer.from(cleaned, 'base64');
            if (!imageBytes || imageBytes.length === 0) {
                throw new Error('Bilddaten ungültig');
            }
        } catch {
            return NextResponse.json({ error: 'Bilddaten ungültig' }, { status: 400 });
        }
    }

    const baseData: any = {
        token,
        title,
        subtitle,
        onboardingRequired,
        ...(typeof description === 'string' ? { description } : {}),
        userId: user.id,
    };
    if (user.admin && Number.isFinite(Number(body?.userId))) {
        baseData.userId = Number(body.userId);
    }
    // RuleSet handling: default assign or create new per request
    try {
        // Optional: client can create a brand new ruleset during story creation
        const newRuleSet = body?.newRuleSet;
        if (newRuleSet && typeof newRuleSet === 'object') {
            const name = String(newRuleSet.name || '').trim();
            const gr = String(newRuleSet.generalRules || '').trim();
            const sr = String(newRuleSet.successRules || '').trim();
            const hr = String(newRuleSet.helpRules || '').trim();
            const er = String(newRuleSet.errorRules || '').trim();
            if (!name || !gr || !sr || !hr || !er) {
                return NextResponse.json({ error: 'Ungültiges newRuleSet (name und alle 4 Regel-Texte sind erforderlich).' }, { status: 400 });
            }
            const createdRuleSet = await MyPrismaClient().ruleSet.create({
                data: { name, generalRules: gr, successRules: sr, helpRules: hr, errorRules: er, createdById: user.id },
            });
            baseData.ruleSetId = createdRuleSet.id;
        } else if (ruleSetId) {
            baseData.ruleSetId = ruleSetId;
        } else {
            // Assign default ruleset if none provided
            let defaultSet = await MyPrismaClient().ruleSet.findUnique({ where: { name: DEFAULT_RULESET_NAME } });
            if (!defaultSet) {
                // Create minimal default on-the-fly if missing
                defaultSet = await MyPrismaClient().ruleSet.create({
                    data: {
                        name: DEFAULT_RULESET_NAME,
                        description: 'Auto-created default RuleSet',
                        generalRules: 'Standardregeln',
                        successRules: 'Success-Regeln',
                        helpRules: 'Help-Regeln',
                        errorRules: 'Error-Regeln',
                    },
                });
            }
            baseData.ruleSetId = defaultSet.id;
        }
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Zuweisen des RuleSets';
        return NextResponse.json({ error: msg }, { status: 500 });
    }

    let imagePayload: Buffer | Uint8Array | undefined;
    if (imageBytes) {
        if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
            imagePayload = Buffer.from(imageBytes.buffer, imageBytes.byteOffset, imageBytes.byteLength);
        } else {
            imagePayload = new Uint8Array(imageBytes.buffer, imageBytes.byteOffset, imageBytes.byteLength);
        }
    }

    try {
        const created = await MyPrismaClient().$transaction(async (tx) => {
            let imageRecord: { id: number } | null = null;
            if (imagePayload) {
                imageRecord = await tx.image.create({
                    data: { imageBase64Bytes: imagePayload as any, imageMimeType: imageMimeType?.trim() || 'image/png' },
                    select: { id: true },
                });
            }
            const story = await tx.story.create({
                data: {
                    ...baseData,
                    ...(imageRecord ? { logoImageId: imageRecord.id } : {}),
                },
            });
            return story;
        });
        return NextResponse.json(created, { status: 201 });
    } catch (e: any) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
            return NextResponse.json({ error: 'Token bereits vergeben' }, { status: 409 });
        }
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Erstellen der Story';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
