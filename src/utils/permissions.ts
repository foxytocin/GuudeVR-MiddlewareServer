import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import MyPrismaClient from './prisma-client';
import { authOptions } from './auth';

export type SessionUser = {
    id: number;
    admin: boolean;
    teacher: boolean;
};

const deny = (status: number, message: string) => NextResponse.json({ error: message }, { status });

export async function getSessionUser(): Promise<SessionUser | null> {
    const session = await getServerSession(authOptions);
    const rawUser = session?.user as any;
    const id = rawUser?.id;
    if (!id) return null;
    return {
        id: Number(id),
        admin: rawUser?.admin === true,
        teacher: rawUser?.teacher === true,
    };
}

// For server actions: they are public endpoints and must check the session themselves.
export async function requireSessionUser(): Promise<SessionUser> {
    const user = await getSessionUser();
    if (!user) throw new Error('Nicht angemeldet');
    return user;
}

export async function requireAdmin(): Promise<SessionUser> {
    const user = await requireSessionUser();
    if (!user.admin) throw new Error('Keine Berechtigung');
    return user;
}

export const canCreateOrEditStories = (user: SessionUser | null) => Boolean(user && (user.admin || user.teacher));

export const canEditStoryForUser = (storyUserId: number | null | undefined, user: SessionUser | null) => {
    if (!user) return false;
    if (user.admin) return true;
    return user.teacher && storyUserId !== null && storyUserId !== undefined && storyUserId === user.id;
};

export async function ensureStoryEditorByStoryId(storyId: number) {
    const user = await getSessionUser();
    if (!user) return { response: deny(401, 'Nicht angemeldet') };
    if (!canCreateOrEditStories(user)) return { response: deny(403, 'Keine Berechtigung für Story-Bearbeitung') };

    const story = await MyPrismaClient().story.findUnique({ where: { id: storyId }, select: { id: true, userId: true } });
    if (!story) return { response: deny(404, 'Story nicht gefunden') };
    if (!canEditStoryForUser(story.userId, user)) return { response: deny(403, 'Fremde Stories dürfen nicht bearbeitet werden') };

    return { user, story };
}

export async function ensureStoryEditorByItemId(itemId: number) {
    const item = await MyPrismaClient().storyItem.findUnique({ where: { id: itemId }, select: { storyId: true } });
    if (!item) return { response: deny(404, 'Story-Item nicht gefunden') };
    return ensureStoryEditorByStoryId(item.storyId);
}

export async function ensureStoryCreator() {
    const user = await getSessionUser();
    if (!user) return { response: deny(401, 'Nicht angemeldet') };
    if (!canCreateOrEditStories(user)) return { response: deny(403, 'Keine Berechtigung zum Anlegen von Stories') };
    return { user };
}

export async function ensureRuleSetEditor(ruleSetId: number) {
    const user = await getSessionUser();
    if (!user) return { response: deny(401, 'Nicht angemeldet') };
    if (!canCreateOrEditStories(user)) return { response: deny(403, 'Keine Berechtigung für Rule-Sets') };

    const ruleSet = await MyPrismaClient().ruleSet.findUnique({
        where: { id: ruleSetId },
        select: { id: true, createdById: true, stories: { select: { userId: true } } },
    });
    if (!ruleSet) return { response: deny(404, 'Rule-Set nicht gefunden') };
    if (user.admin) return { user, ruleSet };

    const hasOwnStory = ruleSet.stories.some((s) => s.userId === user.id);
    const hasForeignStory = ruleSet.stories.some((s) => s.userId !== null && s.userId !== user.id);
    const ownsRuleSet = ruleSet.createdById === user.id || ruleSet.createdById === null;
    // Lehrer dürfen bearbeiten, wenn sie das Rule-Set besitzen oder mindestens eine eigene Story verknüpft ist
    if (!hasOwnStory && !ownsRuleSet) return { response: deny(403, 'Keine Berechtigung für dieses Rule-Set') };

    return { user, ruleSet };
}
