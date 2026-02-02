import { CancleButton } from '@/components/buttons.component';
import { fetchUserDataFromSession } from '@/utils/helper';
import { updateUser } from '@/actions/prisma-user-handler';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function UpdateUserForm() {
    const userData = await fetchUserDataFromSession();
    if (!userData) return redirect('/auth/signin');

    const handleSubmit = async (values: any) => {
        'use server';

        const name = values.get('name');
        const forename = values.get('forename');
        const surename = values.get('surename');
        const fuelsId = values.get('fuelsId');

        await updateUser({ id: userData.id, name, forename, surename, fuelsId });

        revalidatePath('/user/settings');
    };

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 mb-10 rounded shadow-md w-full max-w-2xl">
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
    );
}
