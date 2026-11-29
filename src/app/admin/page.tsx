export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import PageHeader from '@/components/ui/page-header';
import { getAllStoriesWithImageFlag } from '@/actions/prisma-lesson-handler';
import { isLoggedInAsAdmin } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';

export const metadata = { title: 'Verwaltung' };

export default async function AdminOverviewPage() {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const stories = (await getAllStoriesWithImageFlag()) ?? [];
    const [userCount, ruleSetCount, credentialCount] = await Promise.all([MyPrismaClient().user.count(), MyPrismaClient().ruleSet.count(), MyPrismaClient().apiCredential.count()]);
    const missingLogos = stories.filter((story) => !story.hasImage).length;
    const missingEnvironments = stories.filter((story) => !story.hasEnvironment).length;
    const incomplete = [missingLogos && `${missingLogos} ohne Logo`, missingEnvironments && `${missingEnvironments} ohne Umgebung`].filter(Boolean).join(' · ');

    const areas = [
        { href: '/admin/stories/manage', title: 'Stories', count: stories.length, text: 'Bilder prüfen, fehlende Logos und Umgebungen erzeugen, Regel-Sets zuordnen.', note: incomplete },
        { href: '/admin/user', title: 'Benutzer', count: userCount, text: 'Konten anlegen, Rollen vergeben und Passwörter zurücksetzen.' },
        { href: '/admin/rule-sets', title: 'Regel-Sets', count: ruleSetCount, text: 'Vorgaben, nach denen die KI die Antworten der Lernenden bewertet.' },
        { href: '/admin/settings', title: 'KI-Einstellungen', count: credentialCount, text: 'API-Zugänge und Endpunkte für Chat, Sprache und Bilder konfigurieren und testen.', note: credentialCount === 0 ? 'Noch kein API-Zugang hinterlegt' : '' },
    ];

    return (
        <div className="page">
            <PageHeader title="Verwaltung" />
            <ul className="grid gap-4 sm:grid-cols-2">
                {areas.map((area) => (
                    <li key={area.href}>
                        <Link href={area.href} className="card card-body flex h-full flex-col gap-2 transition hover:border-blue-300 hover:no-underline hover:shadow-md">
                            <span className="flex items-baseline justify-between gap-3">
                                <span className="section-title">{area.title}</span>
                                <span className="text-2xl font-semibold tabular-nums text-blue-800">{area.count}</span>
                            </span>
                            <span className="text-sm text-slate-600">{area.text}</span>
                            {area.note && <span className="badge badge-warning mt-auto">{area.note}</span>}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
