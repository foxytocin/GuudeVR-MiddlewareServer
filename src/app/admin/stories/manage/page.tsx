import Link from 'next/link';
import { getAllStories } from '@/actions/prisma-lesson-handler';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { redirect } from 'next/navigation';

const ManageStoriesPage = async () => {
  const admin = await isLoggedInAsAdmin();
  if (!admin) return redirect('/');

  const stories = (await getAllStories()) ?? [];

  return (
    <div className="w-full flex justify-center">
      <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
        <h1 className="text-2xl font-semibold mb-6">Stories verwalten</h1>
        <div className="overflow-x-auto">
          <table className="table-auto border-collapse w-full">
            <thead>
              <tr className="text-left">
                <th className="px-4 py-2 border">ID</th>
                <th className="px-4 py-2 border">Token</th>
                <th className="px-4 py-2 border">Titel</th>
                <th className="px-4 py-2 border">Untertitel</th>
                <th className="px-4 py-2 border">Bearbeiten</th>
              </tr>
            </thead>
            <tbody>
              {stories.map((s) => (
                <tr key={s.id}>
                  <td className="border px-4 py-2">{s.id}</td>
                  <td className="border px-4 py-2">{s.token}</td>
                  <td className="border px-4 py-2">{s.title}</td>
                  <td className="border px-4 py-2">{s.subtitle}</td>
                  <td className="border px-4 py-2">
                    <Link href={`/admin/stories/edit/${s.id}`} className="text-blue-600 hover:text-blue-700 hover:underline">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ManageStoriesPage;
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';
