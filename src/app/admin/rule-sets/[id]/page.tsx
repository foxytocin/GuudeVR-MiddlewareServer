import { notFound, redirect } from 'next/navigation';
import { isLoggedInAsAdmin } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';
import Link from 'next/link';

const EditRuleSetPage = async ({ params, searchParams }: { params: { id: string }; searchParams: { returnTo?: string } }) => {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const idNum = Number(params.id);
    if (!Number.isFinite(idNum)) return notFound();

    const ruleSet = await MyPrismaClient().ruleSet.findUnique({ where: { id: idNum } });
    if (!ruleSet) return notFound();
    const isDefault = ruleSet.name === 'Default VR Rules';
    const usedBy = await MyPrismaClient().story.findMany({ where: { ruleSetId: idNum }, select: { id: true, title: true, token: true } });
    const returnTo = typeof (searchParams as any)?.returnTo === 'string' && (searchParams as any).returnTo.startsWith('/') ? (searchParams as any).returnTo : null;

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
                    {isDefault && <p className="mt-2 text-xs text-amber-700">Hinweis: Aenderungen am Default-Set wirken auf alle verknuepften Stories.</p>}
                </div>

                <form
                    className="space-y-4"
                    action={async (formData: FormData) => {
                        'use server';
                        const name = (formData.get('name') as string)?.trim();
                        const description = (formData.get('description') as string) || null;
                        const generalRules = (formData.get('generalRules') as string) || '';
                        const successRules = (formData.get('successRules') as string) || '';
                        const helpRules = (formData.get('helpRules') as string) || '';
                        const errorRules = (formData.get('errorRules') as string) || '';
                        if (!name) return;
                        await MyPrismaClient().ruleSet.update({
                            where: { id: idNum },
                            data: { name, description, generalRules, successRules, helpRules, errorRules },
                        });
                        redirect(returnTo || '/admin/rule-sets');
                    }}
                >
                    <div>
                        <label className="block mt-8 text-sm font-medium text-gray-700">Name</label>
                        <input name="name" defaultValue={ruleSet.name} className="mt-1 block w-full border rounded px-3 py-2" required />
                    </div>
                    <div>
                        <label className="block mt-8 text-sm font-medium text-gray-700">Beschreibung (optional)</label>
                        <input name="description" defaultValue={ruleSet.description ?? ''} className="mt-1 block w-full border rounded px-3 py-2" />
                    </div>
                    <div>
                        <label className="block  mt-8 text-sm font-medium text-gray-700">Allgemeine Regeln</label>
                        <textarea name="generalRules" defaultValue={ruleSet.generalRules} rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono" required></textarea>
                    </div>
                    <div>
                        <label className="block  mt-8 text-sm font-medium text-gray-700">Regeln (Success-Fall)</label>
                        <textarea name="successRules" defaultValue={ruleSet.successRules} rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono" required></textarea>
                    </div>
                    <div>
                        <label className="block mt-8 text-sm font-medium text-gray-700">Regeln (Help-Fall)</label>
                        <textarea name="helpRules" defaultValue={ruleSet.helpRules} rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono" required></textarea>
                    </div>
                    <div>
                        <label className="block mt-8 text-sm font-medium text-gray-700">Regeln (Error-Fall)</label>
                        <textarea name="errorRules" defaultValue={ruleSet.errorRules} rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono" required></textarea>
                    </div>
                    <div className="flex gap-2 pt-2">
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
                            Speichern
                        </button>
                        <Link href={returnTo || '/admin/rule-sets'} className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded">
                            Abbrechen
                        </Link>
                    </div>
                </form>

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
