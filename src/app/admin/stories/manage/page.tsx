export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { redirect } from 'next/navigation';
import { getAllStoriesWithImageFlag } from '@/actions/prisma-lesson-handler';
import { isLoggedInAsAdmin } from '@/utils/helper';
import AdminStoryList from '@/components/admin-story-list';
import PageHeader from '@/components/ui/page-header';

export const metadata = { title: 'Stories verwalten' };

const ManageStoriesPage = async () => {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const stories = (await getAllStoriesWithImageFlag()) ?? [];

    return (
        <div className="page">
            <PageHeader title="Stories verwalten" description="Prüfe, welche Bilder fehlen, erzeuge sie gesammelt und ordne Regel-Sets zu." />
            <AdminStoryList stories={stories} />
        </div>
    );
};

export default ManageStoriesPage;
