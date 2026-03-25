import { fetchUserDataFromSession } from '@/utils/helper';
import { redirect } from 'next/navigation';
import { getAllUsers, deleteUser, adminUpdateUserRoles, adminUpdateUserPassword } from '@/actions/prisma-user-handler';
import Link from 'next/link';
import { hash } from 'bcryptjs';
import { revalidatePath } from 'next/cache';

export const dynamic = 'force-dynamic';

export default async function ManageUsersPage({
    searchParams,
}: {
    searchParams: Promise<{ status?: string; pwUser?: string }>;
}) {
    const currentUser = await fetchUserDataFromSession();
    if (!currentUser?.admin) return redirect('/');

    const resolvedParams = await searchParams;
    const users = await getAllUsers();
    const status = resolvedParams?.status;
    const pwUserId = resolvedParams?.pwUser ? parseInt(resolvedParams.pwUser, 10) : null;
    const pwUser = pwUserId ? users.find((u) => u.id === pwUserId) ?? null : null;

    const handleDeleteUser = async (values: FormData) => {
        'use server';
        const id = parseInt(values.get('userId')?.toString() ?? '0', 10);
        await deleteUser(id);
        revalidatePath('/admin/user');
        redirect('/admin/user?status=deleted');
    };

    const handleUpdateRoles = async (values: FormData) => {
        'use server';
        const id = parseInt(values.get('userId')?.toString() ?? '0', 10);
        const isAdmin = values.get('admin') === 'on';
        const isTeacher = values.get('teacher') === 'on';
        await adminUpdateUserRoles(id, isAdmin, isTeacher);
        revalidatePath('/admin/user');
        redirect('/admin/user?status=roles-updated');
    };

    const handleResetPassword = async (values: FormData) => {
        'use server';
        const id = parseInt(values.get('userId')?.toString() ?? '0', 10);
        const newPassword = values.get('newPassword')?.toString() ?? '';
        const confirmPassword = values.get('confirmPassword')?.toString() ?? '';

        if (!newPassword || newPassword !== confirmPassword) {
            redirect(`/admin/user?pwUser=${id}&status=password-mismatch`);
        }

        const hashedPassword = await hash(newPassword, 8);
        await adminUpdateUserPassword(id, hashedPassword);
        revalidatePath('/admin/user');
        redirect('/admin/user?status=password-reset');
    };

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 mb-20 rounded shadow-md w-full max-w-6xl">

                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-semibold">Manage Users</h1>
                    <Link href="/admin/user/create" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded hover:no-underline">
                        Create User
                    </Link>
                </div>

                {status === 'deleted' && (
                    <div className="mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                        User wurde gelöscht.
                    </div>
                )}
                {status === 'roles-updated' && (
                    <div className="mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                        Rollen wurden aktualisiert.
                    </div>
                )}
                {status === 'password-reset' && (
                    <div className="mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                        Passwort wurde zurückgesetzt.
                    </div>
                )}

                <div className="overflow-x-auto">
                    <table className="table-auto border-collapse w-full">
                        <thead>
                            <tr className="text-left bg-gray-50">
                                <th className="px-4 py-2 border font-medium text-gray-700">Name / E-Mail</th>
                                <th className="px-4 py-2 border font-medium text-gray-700">Rollen</th>
                                <th className="px-4 py-2 border font-medium text-gray-700">Aktionen</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => (
                                <tr key={user.id} className={pwUserId === user.id ? 'bg-blue-50' : ''}>
                                    <td className="border px-4 py-3">
                                        <p className="font-medium text-gray-900">
                                            {user.forename} {user.surename}
                                            {currentUser.id === user.id && (
                                                <span className="ml-2 text-xs text-gray-400">(Du)</span>
                                            )}
                                        </p>
                                        <p className="text-sm text-gray-500">{user.email}</p>
                                        {user.name && (
                                            <p className="text-xs text-gray-400">@{user.name}</p>
                                        )}
                                    </td>
                                    <td className="border px-4 py-3">
                                        <form action={handleUpdateRoles} className="flex items-center gap-3 flex-wrap">
                                            <input type="hidden" name="userId" value={user.id} />
                                            <label className="flex items-center gap-1.5 text-sm cursor-pointer select-none">
                                                <input type="checkbox" name="admin" defaultChecked={user.admin} className="cursor-pointer" />
                                                Admin
                                            </label>
                                            <label className="flex items-center gap-1.5 text-sm cursor-pointer select-none">
                                                <input type="checkbox" name="teacher" defaultChecked={user.teacher} className="cursor-pointer" />
                                                Teacher
                                            </label>
                                            <button
                                                type="submit"
                                                className="cursor-pointer rounded bg-blue-100 px-3 py-1 text-blue-700 hover:bg-blue-200 text-sm"
                                            >
                                                Speichern
                                            </button>
                                        </form>
                                    </td>
                                    <td className="border px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            {currentUser.id !== user.id && (
                                                <>
                                                    <Link
                                                        href={pwUserId === user.id ? '/admin/user' : `/admin/user?pwUser=${user.id}`}
                                                        className="rounded bg-yellow-100 px-3 py-1 text-yellow-700 hover:bg-yellow-200 text-sm hover:no-underline"
                                                    >
                                                        {pwUserId === user.id ? 'Schließen' : 'Passwort'}
                                                    </Link>
                                                    <form action={handleDeleteUser}>
                                                        <input type="hidden" name="userId" value={user.id} />
                                                        <button
                                                            type="submit"
                                                            className="cursor-pointer rounded bg-red-100 px-3 py-1 text-red-700 hover:bg-red-200 text-sm"
                                                        >
                                                            Löschen
                                                        </button>
                                                    </form>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {pwUser && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                        <h2 className="text-lg font-semibold mb-4">
                            Passwort zurücksetzen —{' '}
                            <span className="font-normal text-gray-600">
                                {pwUser.forename} {pwUser.surename}
                            </span>
                        </h2>
                        {status === 'password-mismatch' && (
                            <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                                Passwörter stimmen nicht überein oder sind leer.
                            </div>
                        )}
                        <form action={handleResetPassword} className="flex items-end gap-4 flex-wrap">
                            <input type="hidden" name="userId" value={pwUser.id} />
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Neues Passwort</label>
                                <input
                                    type="password"
                                    name="newPassword"
                                    required
                                    className="p-2 border border-gray-300 rounded w-48"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Bestätigung</label>
                                <input
                                    type="password"
                                    name="confirmPassword"
                                    required
                                    className="p-2 border border-gray-300 rounded w-48"
                                />
                            </div>
                            <button
                                type="submit"
                                className="cursor-pointer rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 text-sm"
                            >
                                Passwort setzen
                            </button>
                        </form>
                    </div>
                )}

            </div>
        </div>
    );
}
