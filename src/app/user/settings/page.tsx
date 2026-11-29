import { CancleButton } from '@/components/buttons.component';
import { fetchUserDataFromSession } from '@/utils/helper';
import { updateUser, changeOwnPassword } from '@/actions/prisma-user-handler';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSessionUser } from '@/utils/permissions';

export const dynamic = 'force-dynamic';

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

    return (
        <>
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 mb-2 rounded shadow-md w-full max-w-2xl">
                    <h1 className="text-2xl font-semibold mb-6">Update Profile</h1>
                    <form action={handleSubmit}>
                        <div className="flex w-full gap-2">
                            <div className="mb-4 w-1/2">
                                <label htmlFor="forename" className="block text-sm font-medium text-gray-700">
                                    Forename
                                </label>
                                <input name="forename" required defaultValue={userData.forename} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                            </div>
                            <div className="mb-4 w-1/2">
                                <label htmlFor="surename" className="block text-sm font-medium text-gray-700">
                                    Surename
                                </label>
                                <input name="surename" required defaultValue={userData.surename} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                            </div>
                        </div>
                        <div className="mb-4">
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                                Email
                            </label>
                            <input name="email" disabled={true} defaultValue={userData.email} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="flex w-full gap-2">
                            <div className="mb-4 w-2/3">
                                <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                                    Nickname
                                </label>
                                <input name="name" required defaultValue={userData.name} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                            </div>
                            <div className="mb-4 w-1/3">
                                <label htmlFor="fuelsId" className="block text-sm font-medium text-gray-700">
                                    guudeID*
                                </label>
                                <input name="fuelsId" defaultValue={userData.fuelsId} placeholder="XXXXXX" minLength={6} maxLength={6} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                            </div>
                        </div>
                        <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 cursor-pointer">
                            Update
                        </button>
                        <CancleButton redirectUrl={`/`} buttonTitle={'Cancel'} buttonColor={'red'} />
                    </form>
                    <p className="text-sm font-light mt-4">* optional to connect account with GuudeVR-Application</p>
                </div>
            </div>

            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 mb-10 rounded shadow-md w-full max-w-2xl">
                    <h1 className="text-2xl font-semibold mb-6">Passwort ändern</h1>

                    {pwStatus === 'success' && <div className="mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">Passwort wurde erfolgreich geändert.</div>}
                    {pwStatus === 'wrong-password' && <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Das alte Passwort ist falsch.</div>}
                    {pwStatus === 'mismatch' && <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Die neuen Passwörter stimmen nicht überein.</div>}
                    {pwStatus === 'error' && <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Fehler beim Ändern des Passworts.</div>}

                    <form action={handlePasswordChange}>
                        <div className="mb-4">
                            <label htmlFor="oldPassword" className="block text-sm font-medium text-gray-700">
                                Altes Passwort
                            </label>
                            <input name="oldPassword" type="password" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
                                Neues Passwort
                            </label>
                            <input name="newPassword" type="password" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                Neues Passwort bestätigen
                            </label>
                            <input name="confirmPassword" type="password" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 cursor-pointer">
                            Passwort speichern
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
