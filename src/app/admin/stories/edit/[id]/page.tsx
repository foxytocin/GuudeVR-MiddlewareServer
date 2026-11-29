export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { notFound, redirect } from 'next/navigation';
import { unstable_noStore as noStore } from 'next/cache';
import { isLoggedInAsAdmin } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';
import StoryRulesEditor from '@/components/story-rules-editor';
import PageHeader from '@/components/ui/page-header';

export const metadata = { title: 'Regeln zuordnen' };

async function getData(id: number) {
  const story = await MyPrismaClient().story.findUnique({ where: { id }, include: { ruleSet: true } });
  const ruleSets = await MyPrismaClient().ruleSet.findMany({ orderBy: { name: 'asc' } });
  return { story, ruleSets };
}

const EditStoryPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const resolvedParams = await params;
  noStore();
  const admin = await isLoggedInAsAdmin();
  if (!admin) return redirect('/');

  const idNum = Number(resolvedParams.id);
  if (!Number.isFinite(idNum)) return notFound();

  const { story, ruleSets } = await getData(idNum);
  if (!story) return notFound();

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title={`Regeln für „${story.title.trim()}“`} description={`Token ${story.token}`} back={{ href: '/admin/stories/manage', label: 'Stories' }} />
      <div className="card card-body">
        <StoryRulesEditor key={`${story.id}-${story.ruleSetId ?? "none"}-${ruleSets.length}`} story={{ id: story.id, ruleSetId: story.ruleSetId ?? undefined, ruleSet: story.ruleSet ?? null }} ruleSets={ruleSets as any} />
      </div>
    </div>
  );
};

export default EditStoryPage;
