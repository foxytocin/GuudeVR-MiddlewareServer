export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';
import MyPrismaClient from '@/utils/prisma-client';
import { StoryBranchPath } from '@prisma/client';
import { ensureStoryEditorByStoryId } from '@/utils/permissions';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    noStore();
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

    try {
        const story = await MyPrismaClient().story.findUnique({
            where: { id: idNum },
            include: {
                storyItems: {
                    where: { branchPath: StoryBranchPath.MAIN, branchParentId: null },
                    orderBy: { orderNumber: 'asc' },
                    include: { branchChildren: { orderBy: { orderNumber: 'asc' }, include: { branchChildren: { orderBy: { orderNumber: 'asc' } } } } },
                },
                user: { select: { id: true } },
                ruleSet: true,
            },
        });
        if (!story) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });
        return NextResponse.json(story);
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Laden';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

    const guard = await ensureStoryEditorByStoryId(idNum);
    if ('response' in guard) return guard.response;
    const sessionUser = guard.user;

    let body: any;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
    }

    // Load current story including RuleSet
    const story = await MyPrismaClient().story.findUnique({ where: { id: idNum }, include: { ruleSet: true } });
    if (!story) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });

    const data: any = {};
    if (typeof body.title === 'string') data.title = body.title;
    if (typeof body.subtitle === 'string') data.subtitle = body.subtitle;
    if (typeof body.onboardingRequired === 'boolean') data.onboardingRequired = body.onboardingRequired;
    if (typeof body.description === 'string') data.description = body.description;
    if (sessionUser.admin && Number.isFinite(Number(body.userId))) data.userId = Number(body.userId);

    const requestedRuleSetId = Number.isFinite(Number(body.ruleSetId)) ? Number(body.ruleSetId) : undefined;
    const newRuleSet = body?.newRuleSet;

    try {
        if (newRuleSet && typeof newRuleSet === 'object') {
            // Explicit creation of a new RuleSet and assignment
            const name = String(newRuleSet.name || '').trim();
            const gr = String(newRuleSet.generalRules || '').trim();
            const sr = String(newRuleSet.successRules || '').trim();
            const hr = String(newRuleSet.helpRules || '').trim();
            const er = String(newRuleSet.errorRules || '').trim();
            if (!name || !gr || !sr || !hr || !er) {
                return NextResponse.json({ error: 'Ungültiges newRuleSet (name und alle 4 Regel-Texte sind erforderlich).' }, { status: 400 });
            }
            const created = await MyPrismaClient().ruleSet.create({ data: { name, generalRules: gr, successRules: sr, helpRules: hr, errorRules: er } });
            data.ruleSetId = created.id;
        } else if (typeof requestedRuleSetId === 'number') {
            // Reassign to another existing RuleSet
            data.ruleSetId = requestedRuleSetId;
        } else if (story.ruleSet && story.ruleSet.name === DEFAULT_RULESET_NAME && (typeof body.generalRules === 'string' || typeof body.successRules === 'string' || typeof body.helpRules === 'string' || typeof body.errorRules === 'string')) {
            // Copy-on-write: create new RuleSet if trying to change default via story edit
            const name = String(body?.newRuleSetName || '').trim();
            if (!name) {
                return NextResponse.json({ error: 'newRuleSetName ist erforderlich, um vom Default RuleSet zu kopieren.' }, { status: 400 });
            }
            const gr = typeof body.generalRules === 'string' ? body.generalRules : story.ruleSet.generalRules;
            const sr = typeof body.successRules === 'string' ? body.successRules : story.ruleSet.successRules;
            const hr = typeof body.helpRules === 'string' ? body.helpRules : story.ruleSet.helpRules;
            const er = typeof body.errorRules === 'string' ? body.errorRules : story.ruleSet.errorRules;
            const created = await MyPrismaClient().ruleSet.create({ data: { name, generalRules: gr, successRules: sr, helpRules: hr, errorRules: er } });
            data.ruleSetId = created.id;
        } else {
            if (Object.keys(data).length === 0) {
                return NextResponse.json({ error: 'Keine gültigen Felder zum Aktualisieren' }, { status: 400 });
            }

            const updated = await MyPrismaClient().story.update({ where: { id: idNum }, data });
            return NextResponse.json(updated);
        }
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Aktualisieren';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
    // For branches that set data (e.g., new or reassigned RuleSet) but didn't return yet,
    // persist the story update now and return the updated story.
    try {
        if (Object.keys(data).length === 0) {
            return NextResponse.json({ error: 'Keine gültigen Felder zum Aktualisieren' }, { status: 400 });
        }
        const updated = await MyPrismaClient().story.update({ where: { id: idNum }, data });
        return NextResponse.json(updated);
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Aktualisieren';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) {
        return NextResponse.json({ error: 'Ungültige ID' }, { status: 400 });
    }

    const guard = await ensureStoryEditorByStoryId(idNum);
    if ('response' in guard) return guard.response;

    try {
        // Erst Child-Records löschen, dann Story (da Relation restriktiv sein kann)
        await MyPrismaClient().storyItem.deleteMany({ where: { storyId: idNum } });
        await MyPrismaClient().story.delete({ where: { id: idNum } });
        return NextResponse.json({ success: true });
    } catch (e: any) {
        const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Löschen';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
