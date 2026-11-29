export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import Link from 'next/link';
import MyPrismaClient from '@/utils/prisma-client';
import { fetchUserDataFromSession, hasStoryEditorRole } from '@/utils/helper';
import { redirect } from 'next/navigation';
import { unstable_noStore as noStore } from 'next/cache';
import PageHeader from '@/components/ui/page-header';

export const metadata = { title: 'Regel-Sets' };

const RuleSetsPage = async () => {
    noStore();
    const canEdit = await hasStoryEditorRole();
    if (!canEdit) return redirect('/');

    const sessionUser = await fetchUserDataFromSession();
    const rawRuleSets = await MyPrismaClient().ruleSet.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { stories: true } }, stories: { select: { userId: true } } } as any,
    });
    const ruleSets = sessionUser?.admin
        ? rawRuleSets
        : rawRuleSets.filter((rs: any) => {
              const ownsAnyStory = (rs.stories || []).some((s: any) => s.userId === sessionUser?.id);
              const ownsRuleSet = rs.createdById === sessionUser?.id || rs.createdById === null;
              return ownsAnyStory || ownsRuleSet;
          });

    return (
        <div className="page">
            <PageHeader
                title="Regel-Sets"
                description="Ein Regel-Set legt fest, wie die KI die Antworten in einer Story bewertet und was sie zurückmeldet."
                actions={
                    <Link href="/admin/rule-sets/create" className="btn btn-primary">
                        Neues Regel-Set
                    </Link>
                }
            />
            <div className="card overflow-hidden">
                {ruleSets.length === 0 ? (
                    <p className="card-body text-sm text-slate-600">Noch keine Regel-Sets vorhanden.</p>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Beschreibung</th>
                                <th>Verwendung</th>
                                <th>
                                    <span className="sr-only">Aktionen</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {ruleSets.map((rs: any) => {
                                const count = rs?._count?.stories ?? 0;
                                return (
                                    <tr key={rs.id}>
                                        <td className="font-medium">{rs.name}</td>
                                        <td data-label="Beschreibung" className="text-slate-600">
                                            {rs.description || '–'}
                                        </td>
                                        <td data-label="Verwendung" className="whitespace-nowrap">
                                            <span className={`badge ${count > 0 ? 'badge-success' : ''}`}>{count === 0 ? 'Unbenutzt' : count === 1 ? '1 Story' : `${count} Stories`}</span>
                                        </td>
                                        <td className="md:text-right">
                                            <Link href={`/admin/rule-sets/${rs.id}`} className="btn btn-secondary btn-sm" aria-label={`${rs.name} bearbeiten`}>
                                                Bearbeiten
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default RuleSetsPage;
