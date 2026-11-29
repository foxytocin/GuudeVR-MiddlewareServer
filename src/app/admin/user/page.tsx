import { fetchUserDataFromSession } from '@/utils/helper';
import { redirect } from 'next/navigation';
import { getAllUsers, deleteUser, adminUpdateUserRoles, adminUpdateUserPassword } from '@/actions/prisma-user-handler';
import Link from 'next/link';
import { hash } from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import AdminPasswordResetModal from '@/components/admin-password-reset-modal';
import AdminDeleteUserButton from '@/components/admin-delete-user-button';
import { requireAdmin } from '@/utils/permissions';
import PageHeader from '@/components/ui/page-header';

export const metadata = { title: 'Benutzer' };

export const dynamic = 'force-dynamic';

export default async function ManageUsersPage({
    searchParams,
}: {
    searchParams: Promise<{ status?: string }>;
}) {
    const currentUser = await fetchUserDataFromSession();
    if (!currentUser?.admin) return redirect('/');

    const resolvedParams = await searchParams;
    const users = await getAllUsers();
    const status = resolvedParams?.status;

    const handleDeleteUser = async (values: FormData) => {
        'use server';
        await requireAdmin();
        const id = parseInt(values.get('userId')?.toString() ?? '0', 10);
        await deleteUser(id);
        revalidatePath('/admin/user');
        redirect('/admin/user?status=deleted');
    };

    const handleUpdateRoles = async (values: FormData) => {
        'use server';
        await requireAdmin();
        const currentUserInner = await fetchUserDataFromSession();
        const id = parseInt(values.get('userId')?.toString() ?? '0', 10);
        const isAdmin = currentUserInner?.id === id ? (currentUserInner.admin ?? true) : values.get('admin') === 'on';
        const isTeacher = values.get('teacher') === 'on';
        await adminUpdateUserRoles(id, isAdmin, isTeacher);
        revalidatePath('/admin/user');
        redirect('/admin/user?status=roles-updated');
    };

    const handleResetPassword = async (values: FormData) => {
        'use server';
        await requireAdmin();
        const id = parseInt(values.get('userId')?.toString() ?? '0', 10);
        const newPassword = values.get('newPassword')?.toString() ?? '';
        const confirmPassword = values.get('confirmPassword')?.toString() ?? '';

        if (!newPassword || newPassword !== confirmPassword) return;

        const hashedPassword = await hash(newPassword, 8);
        await adminUpdateUserPassword(id, hashedPassword);
        revalidatePath('/admin/user');
        redirect('/admin/user?status=password-reset');
    };

    const notices: Record<string, string> = {
        created: 'Benutzer wurde angelegt.',
        deleted: 'Benutzer wurde gelöscht.',
        'roles-updated': 'Rollen wurden gespeichert.',
        'password-reset': 'Passwort wurde zurückgesetzt.',
    };

    return (
        <div className="page">
            <PageHeader
                title="Benutzer"
                description="Admins verwalten alles. Lehrende können eigene Stories anlegen und bearbeiten."
                actions={
                    <Link href="/admin/user/create" className="btn btn-primary">
                        Benutzer anlegen
                    </Link>
                }
            />

            {status && notices[status] && (
                <p className="notice notice-success mb-4" role="status">
                    {notices[status]}
                </p>
            )}

            <div className="card overflow-hidden">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Name und E-Mail</th>
                            <th>Rollen</th>
                            <th>Aktionen</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => {
                            const isSelf = currentUser.id === user.id;
                            const displayName = [user.forename, user.surename].filter(Boolean).join(' ') || user.name;
                            return (
                                <tr key={user.id}>
                                    <td>
                                        <p className="font-medium text-slate-900">
                                            {displayName}
                                            {isSelf && <span className="badge ml-2">Du</span>}
                                        </p>
                                        <p className="break-all text-slate-600">{user.email}</p>
                                        {user.name && <p className="text-xs text-slate-500">@{user.name}</p>}
                                    </td>
                                    <td data-label="Rollen">
                                        <form action={handleUpdateRoles} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                            <input type="hidden" name="userId" value={user.id} />
                                            <label className={`flex select-none items-center gap-1.5 ${isSelf ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`} title={isSelf ? 'Die eigene Admin-Rolle lässt sich nicht entfernen.' : undefined}>
                                                <input type="checkbox" name="admin" defaultChecked={user.admin} disabled={isSelf} className="h-4 w-4" />
                                                Admin
                                            </label>
                                            <label className="flex cursor-pointer select-none items-center gap-1.5">
                                                <input type="checkbox" name="teacher" defaultChecked={user.teacher} className="h-4 w-4" />
                                                Lehrende
                                            </label>
                                            <button type="submit" className="btn btn-secondary btn-sm" aria-label={`Rollen von ${displayName} speichern`}>
                                                Speichern
                                            </button>
                                        </form>
                                    </td>
                                    <td data-label="Aktionen">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {isSelf ? (
                                                <Link href="/user/settings" className="btn btn-secondary btn-sm">
                                                    Eigenes Profil
                                                </Link>
                                            ) : (
                                                <>
                                                    <AdminPasswordResetModal action={handleResetPassword} userId={user.id} userName={displayName} />
                                                    <AdminDeleteUserButton action={handleDeleteUser} userId={user.id} userName={displayName} />
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
