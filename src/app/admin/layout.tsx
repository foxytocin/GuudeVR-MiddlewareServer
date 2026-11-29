import AdminNav from '@/components/ui/admin-nav';
import { isLoggedInAsAdmin } from '@/utils/helper';

// Navigation only. Every page below checks the permission itself.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const admin = await isLoggedInAsAdmin();

    return (
        <>
            {admin && <AdminNav />}
            {children}
        </>
    );
}
