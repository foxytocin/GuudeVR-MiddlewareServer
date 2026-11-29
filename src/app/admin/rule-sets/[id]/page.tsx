import { notFound, redirect } from 'next/navigation';
import { fetchUserDataFromSession, hasStoryEditorRole } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';
import AdminRuleSetEditor from '@/components/admin-rule-set-editor';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';
import { ensureRuleSetEditor } from '@/utils/permissions';
import Link from 'next/link';
import PageHeader from '@/components/ui/page-header';
import ConfirmSubmitButton from '@/components/ui/confirm-submit-button';

export const metadata = { title: 'Regel-Set bearbeiten' };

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
        <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
            <PageHeader title={ruleSet.name} description={usedBy.length === 0 ? 'Wird von keiner Story verwendet.' : usedBy.length === 1 ? 'Wird von 1 Story verwendet.' : `Wird von ${usedBy.length} Stories verwendet.`} back={returnTo ? { href: returnTo, label: 'Zurück zur Story' } : { href: '/admin/rule-sets', label: 'Regel-Sets' }} />

            {usedBy.length > 0 && (
                <ul className="mb-6 flex flex-wrap gap-2">
                    {usedBy.slice(0, 8).map((s) => (
                        <li key={s.id}>
                            <Link href={`/stories/${s.token}`} className="badge hover:bg-slate-200">
                                {s.title} ({s.token})
                            </Link>
                        </li>
                    ))}
                    {usedBy.length > 8 && <li className="badge">und {usedBy.length - 8} weitere</li>}
                </ul>
            )}

            <div className="card card-body">
                <AdminRuleSetEditor ruleSet={ruleSetForClient} usedBy={usedBy} returnTo={returnTo} isDefault={isDefault} ruleSets={allRuleSets} returnStory={returnStory} />
            </div>

            {!isDefault && (
                <form
                    className="mt-6 flex flex-wrap items-center gap-3"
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
                    <ConfirmSubmitButton label="Regel-Set löschen" title="Regel-Set löschen" message={`Soll „${ruleSet.name}“ wirklich gelöscht werden?`} className="btn btn-danger-quiet btn-sm" disabled={usedBy.length > 0} />
                    {usedBy.length > 0 && <p className="text-xs text-slate-500">Löschen geht erst, wenn keine Story das Set verwendet.</p>}
                </form>
            )}
        </div>
    );
};

export default EditRuleSetPage;
