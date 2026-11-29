import { notFound, redirect } from 'next/navigation';
import { fetchUserDataFromSession, hasStoryEditorRole } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';
import AdminRuleSetEditor from '@/components/admin-rule-set-editor';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';
import { ensureRuleSetEditor } from '@/utils/permissions';

const EditRuleSetPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ returnTo?: string }>;
}) => {
    const resolvedParams = await params;
    const resolvedSearchParams = await searchParams;
    const canEdit = await hasStoryEditorRole();
    if (!canEdit) return redirect('/');
    const sessionUser = await fetchUserDataFromSession();
    if (!sessionUser) return redirect('/');

    const idNum = Number(resolvedParams.id);
    if (!Number.isFinite(idNum)) return notFound();

    const ruleSet = await MyPrismaClient().ruleSet.findUnique({ where: { id: idNum } });
    if (!ruleSet) return notFound();
    const isDefault = ruleSet.name === DEFAULT_RULESET_NAME;
    const usedBy = await MyPrismaClient().story.findMany({ where: { ruleSetId: idNum }, select: { id: true, title: true, token: true, userId: true } });
    if (!sessionUser.admin) {
        const ownsAnyStory = usedBy.some((s) => s.userId === sessionUser.id);
        const ownsRuleSet = ruleSet.createdById === sessionUser.id || ruleSet.createdById === null;
        if (!ownsAnyStory && !ownsRuleSet) return redirect('/');
    }
    const allRuleSets = sessionUser.admin
        ? await MyPrismaClient().ruleSet.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })
        : await MyPrismaClient().ruleSet.findMany({
              select: { id: true, name: true, createdById: true, stories: { select: { userId: true } } },
              orderBy: { name: 'asc' },
          }).then((list) =>
              list
                  .filter((rs: any) => {
                      const ownsAnyStory = (rs.stories || []).some((s: any) => s.userId === sessionUser.id);
                      const ownsRuleSet = rs.createdById === sessionUser.id || rs.createdById === null;
                      return ownsAnyStory || ownsRuleSet;
                  })
                  .map((rs: any) => ({ id: rs.id, name: rs.name }))
          );
    const returnToRaw =
        typeof (resolvedSearchParams as any)?.returnTo === 'string' && (resolvedSearchParams as any).returnTo.startsWith('/')
            ? (resolvedSearchParams as any).returnTo
            : null;
    let returnStory: { id: number; token: string; ruleSetId: number | null } | null = null;
    if (returnToRaw && returnToRaw.startsWith('/stories/')) {
        const parts = returnToRaw.split('/');
        const token = parts.length >= 3 ? parts[2] : null;
        if (token) {
            const story = await MyPrismaClient().story.findUnique({ where: { token }, select: { id: true, token: true, ruleSetId: true } });
            if (story) returnStory = { id: story.id, token: story.token, ruleSetId: story.ruleSetId ?? null };
        }
    }
    const returnTo = returnToRaw;
    const ruleSetForClient = {
        id: ruleSet.id,
        name: ruleSet.name,
        description: ruleSet.description ?? null,
        generalRules: ruleSet.generalRules,
        successRules: ruleSet.successRules,
        helpRules: ruleSet.helpRules,
        errorRules: ruleSet.errorRules,
    };

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-4xl">
                <h1 className="text-2xl font-semibold mb-2">Regel-Set bearbeiten: {ruleSet.name}</h1>

                <div className="mb-4 text-sm text-slate-700">
                    <span className="font-medium">Verwendet von:</span> {usedBy.length} Stories
                    {usedBy.length > 0 && (
                        <ul className="mt-1 list-disc list-inside text-slate-600">
                            {usedBy.slice(0, 6).map((s) => (
                                <li key={s.id}>
                                    {s.title} ({s.token})
                                </li>
                            ))}
                            {usedBy.length > 6 && <li>…und weitere</li>}
                        </ul>
                    )}
                </div>

                <AdminRuleSetEditor ruleSet={ruleSetForClient} usedBy={usedBy} returnTo={returnTo} isDefault={isDefault} ruleSets={allRuleSets} returnStory={returnStory} />

                {!isDefault && (
                    <form
                        className="mt-6"
                        action={async () => {
                            'use server';
                            const guard = await ensureRuleSetEditor(idNum);
                            if ('response' in guard) throw new Error('Keine Berechtigung');
                            const count = await MyPrismaClient().story.count({ where: { ruleSetId: idNum } });
                            if (count === 0) {
                                await MyPrismaClient().ruleSet.delete({ where: { id: idNum } });
                                redirect('/admin/rule-sets');
                            }
                        }}
                    >
                        <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded" disabled={false}>
                            Löschen
                        </button>
                        <p className="text-xs text-gray-500 mt-1">Nur möglich, wenn kein Story das Set nutzt.</p>
                    </form>
                )}
            </div>
        </div>
    );
};

export default EditRuleSetPage;
