import { CancleButton } from '@/components/buttons.component';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { redirect } from 'next/navigation';
import { hash } from 'bcryptjs';
import { createNewUser } from '@/actions/prisma-user-handler';
import { requireAdmin } from '@/utils/permissions';

export default async function UserForm() {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const handleSubmit = async (values: any) => {
        'use server';
        await requireAdmin();

        const email = values.get('email');
        const name = values.get('name');
        let password = values.get('password');
        const forename = values.get('forename');
        const surename = values.get('surename');
        const fuelsId = values.get('fuelsId');
        const admin = values.get('admin') == 'on' ? true : false;
        const teacher = values.get('teacher') == 'on' ? true : false;

        password = await hash(password, 8);

        await createNewUser({ email, name, password, forename, surename, fuelsId, admin, teacher }).then((success) => {
            if (success) {
                redirect(`/admin/user`);
            }

            console.log('Error creating new user');
        });
    };

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 mb-20 rounded shadow-md w-full max-w-2xl">
                <h1 className="text-2xl font-semibold mb-6">New User Profile</h1>
                <form action={handleSubmit}>
                    <div className="flex w-full gap-2">
                        <div className="mb-4 w-1/2">
                            <label htmlFor="forename" className="block text-sm font-medium text-gray-700">
                                Forename
                            </label>
                            <input name="forename" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4 w-1/2">
                            <label htmlFor="surename" className="block text-sm font-medium text-gray-700">
                                Surename
                            </label>
                            <input name="surename" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            Email
                        </label>
                        <input name="email" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                    </div>
                    <div className="flex w-full gap-2">
                        <div className="mb-4 w-2/3">
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                                Nickname
                            </label>
                            <input name="name" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4 w-1/3">
                            <label htmlFor="fuelsId" className="block text-sm font-medium text-gray-700">
                                fuels ID*
                            </label>
                            <input name="fuelsId" placeholder="XXXXXX" minLength={6} maxLength={6} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>
                    <div className="flex w-full gap-2">
                        <div className="mb-4 w-2/3">
                            <label htmlFor="admin" className="block text-sm font-medium text-gray-700">
                                Admin
                            </label>
                            <input name="admin" type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4 w-1/3">
                            <label htmlFor="teacher" className="block text-sm font-medium text-gray-700">
                                Teacher
                            </label>
                            <input name="teacher" type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                            Password
                        </label>
                        <input name="password" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                    </div>
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 cursor-pointer">
                        Create User
                    </button>
                    <CancleButton redirectUrl={`/admin/user`} buttonTitle={'Cancel'} buttonColor={'red'} />
                </form>
                <p className="text-sm font-light mt-4">* optional to connect account with fuelsME-Application</p>
            </div>
        </div>
    );
}
