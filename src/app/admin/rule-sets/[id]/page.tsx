import { notFound, redirect } from 'next/navigation';
import { isLoggedInAsAdmin } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';
import AdminRuleSetEditor from '@/components/admin-rule-set-editor';

const EditRuleSetPage = async ({ params, searchParams }: { params: { id: string }; searchParams: { returnTo?: string } }) => {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) return notFound();

    const ruleSet = await MyPrismaClient().ruleSet.findUnique({ where: { id: idNum } });
    if (!ruleSet) return notFound();
    const isDefault = ruleSet.name === 'Default VR Rules';
    const usedBy = await MyPrismaClient().story.findMany({ where: { ruleSetId: idNum }, select: { id: true, title: true, token: true } });
    const allRuleSets = await MyPrismaClient().ruleSet.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } });
    const returnToRaw = typeof (searchParams as any)?.returnTo === 'string' && (searchParams as any).returnTo.startsWith('/') ? (searchParams as any).returnTo : null;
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
