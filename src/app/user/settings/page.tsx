import PageHeader from '@/components/ui/page-header';
import { fetchUserDataFromSession } from '@/utils/helper';
import { updateUser, changeOwnPassword } from '@/actions/prisma-user-handler';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSessionUser } from '@/utils/permissions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mein Profil' };

export default async function UpdateUserForm({ searchParams }: { searchParams: Promise<{ pwStatus?: string }> }) {
    const userData = await fetchUserDataFromSession();
    if (!userData) return redirect('/auth/signin');

    const resolvedParams = await searchParams;
    const pwStatus = resolvedParams?.pwStatus;

    const handleSubmit = async (values: any) => {
        'use server';
        const user = await requireSessionUser();

        const name = values.get('name');
        const forename = values.get('forename');
        const surename = values.get('surename');
        const fuelsId = values.get('fuelsId');

        await updateUser({ id: user.id, name, forename, surename, fuelsId });

        revalidatePath('/user/settings');
    };

    const handlePasswordChange = async (values: FormData) => {
        'use server';
        const user = await requireSessionUser();

        const oldPassword = values.get('oldPassword')?.toString() ?? '';
        const newPassword = values.get('newPassword')?.toString() ?? '';
        const confirmPassword = values.get('confirmPassword')?.toString() ?? '';

        if (!newPassword || newPassword !== confirmPassword) {
            redirect('/user/settings?pwStatus=mismatch');
        }

        const result = await changeOwnPassword(user.id, oldPassword, newPassword);

        if (!result.success) {
            const status = result.error === 'wrong-password' ? 'wrong-password' : 'error';
            redirect(`/user/settings?pwStatus=${status}`);
        }

        redirect('/user/settings?pwStatus=success');
    };

    const passwordNotices: Record<string, { ok: boolean; text: string }> = {
        success: { ok: true, text: 'Passwort wurde geändert.' },
        'wrong-password': { ok: false, text: 'Das alte Passwort ist falsch.' },
        mismatch: { ok: false, text: 'Die neuen Passwörter stimmen nicht überein.' },
        error: { ok: false, text: 'Das Passwort konnte nicht geändert werden.' },
    };
    const passwordNotice = pwStatus ? passwordNotices[pwStatus] : undefined;

    return (
        <div className="page">
            <PageHeader title="Mein Profil" />
            <div className="grid items-start gap-6 lg:grid-cols-2">
                <section className="card card-body" aria-labelledby="profile-title">
                    <h2 id="profile-title" className="section-title mb-4">
                        Angaben
                    </h2>
                    <form action={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="label">
                                Vorname
                                <input name="forename" autoComplete="given-name" required defaultValue={userData.forename} className="input" />
                            </label>
                            <label className="label">
                                Nachname
                                <input name="surename" autoComplete="family-name" required defaultValue={userData.surename} className="input" />
                            </label>
                        </div>
                        <label className="label">
                            E-Mail
                            <input name="email" disabled defaultValue={userData.email} className="input" />
                        </label>
                        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                            <label className="label">
                                Spitzname
                                <input name="name" autoComplete="nickname" required defaultValue={userData.name} className="input" />
                            </label>
                            <label className="label">
                                guudeID (optional)
                                <input name="fuelsId" defaultValue={userData.fuelsId} placeholder="XXXXXX" minLength={6} maxLength={6} className="input" />
                            </label>
                        </div>
                        <p className="hint">Mit der guudeID verbindest du dein Konto mit der GuudeVR-Anwendung.</p>
                        <button type="submit" className="btn btn-primary">
                            Angaben speichern
                        </button>
                    </form>
                </section>

                <section className="card card-body" aria-labelledby="password-title">
                    <h2 id="password-title" className="section-title mb-4">
                        Passwort ändern
                    </h2>
                    {passwordNotice && (
                        <p className={`notice mb-4 ${passwordNotice.ok ? 'notice-success' : 'notice-error'}`} role="status">
                            {passwordNotice.text}
                        </p>
                    )}
                    <form action={handlePasswordChange} className="space-y-4">
                        <label className="label">
                            Altes Passwort
                            <input name="oldPassword" type="password" autoComplete="current-password" required className="input" />
                        </label>
                        <label className="label">
                            Neues Passwort
                            <input name="newPassword" type="password" autoComplete="new-password" required className="input" />
                        </label>
                        <label className="label">
                            Neues Passwort wiederholen
                            <input name="confirmPassword" type="password" autoComplete="new-password" required className="input" />
                        </label>
                        <button type="submit" className="btn btn-primary">
                            Passwort speichern
                        </button>
                    </form>
                </section>
            </div>
        </div>
    );
}
