import { redirect } from 'next/navigation';
import Link from 'next/link';
import { hash } from 'bcryptjs';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { createNewUser } from '@/actions/prisma-user-handler';
import { requireAdmin } from '@/utils/permissions';
import PageHeader from '@/components/ui/page-header';

export const metadata = { title: 'Benutzer anlegen' };

export default async function UserForm({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const { status } = await searchParams;

    const handleSubmit = async (values: FormData) => {
        'use server';
        await requireAdmin();

        const email = values.get('email')?.toString() ?? '';
        const name = values.get('name')?.toString() ?? '';
        const password = await hash(values.get('password')?.toString() ?? '', 8);
        const forename = values.get('forename')?.toString() ?? '';
        const surename = values.get('surename')?.toString() ?? '';
        const fuelsId = values.get('fuelsId')?.toString() ?? '';
        const admin = values.get('admin') == 'on';
        const teacher = values.get('teacher') == 'on';

        const success = await createNewUser({ email, name, password, forename, surename, fuelsId, admin, teacher });
        redirect(success ? '/admin/user?status=created' : '/admin/user/create?status=error');
    };

    return (
        <div className="page-narrow">
            <PageHeader title="Benutzer anlegen" back={{ href: '/admin/user', label: 'Benutzer' }} />
            {status === 'error' && (
                <p className="notice notice-error mb-4" role="alert">
                    Der Benutzer konnte nicht angelegt werden. Wird die E-Mail-Adresse schon verwendet?
                </p>
            )}
            <form action={handleSubmit} className="card card-body space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="label">
                        Vorname
                        <input name="forename" autoComplete="off" required className="input" />
                    </label>
                    <label className="label">
                        Nachname
                        <input name="surename" autoComplete="off" required className="input" />
                    </label>
                </div>
                <label className="label">
                    E-Mail
                    <input name="email" type="email" autoComplete="off" required className="input" />
                </label>
                <label className="label">
                    Anfangspasswort
                    <input name="password" type="password" autoComplete="new-password" required className="input" />
                </label>
                <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                    <label className="label">
                        Spitzname
                        <input name="name" autoComplete="off" required className="input" />
                    </label>
                    <label className="label">
                        guudeID (optional)
                        <input name="fuelsId" autoComplete="off" placeholder="XXXXXX" minLength={6} maxLength={6} className="input" />
                    </label>
                </div>
                <fieldset className="space-y-2">
                    <legend className="label mb-2">Rollen</legend>
                    <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="teacher" className="h-4 w-4" />
                        Lehrende (eigene Stories anlegen und bearbeiten)
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="admin" className="h-4 w-4" />
                        Admin (voller Zugriff)
                    </label>
                </fieldset>
                <div className="flex justify-between border-t border-slate-100 pt-4">
                    <Link href="/admin/user" className="btn btn-secondary">
                        Abbrechen
                    </Link>
                    <button type="submit" className="btn btn-primary">
                        Benutzer anlegen
                    </button>
                </div>
            </form>
        </div>
    );
}
