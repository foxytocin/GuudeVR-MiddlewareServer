export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import Link from 'next/link';
import MyPrismaClient from '@/utils/prisma-client';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { redirect } from 'next/navigation';
import { unstable_noStore as noStore } from 'next/cache';

const RuleSetsPage = async () => {
  noStore();
  const admin = await isLoggedInAsAdmin();
  if (!admin) return redirect('/');

  const ruleSets = await MyPrismaClient().ruleSet.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { stories: true } } } as any,
  });

  return (
    <div className="w-full flex justify-center">
      <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-5xl">
        <h1 className="text-2xl font-semibold mb-6">Regel-Sets verwalten</h1>
        <div className="mb-4">
          <Link href="/admin/rule-sets/create" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
            Neues Regel-Set
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table-auto border-collapse w-full">
            <thead>
              <tr className="text-left">
                <th className="px-4 py-2 border">Name</th>
                <th className="px-4 py-2 border">Beschreibung</th>
                <th className="px-4 py-2 border">Verwendet von</th>
                <th className="px-4 py-2 border">Bearbeiten</th>
              </tr>
            </thead>
            <tbody>
              {ruleSets.map((rs: any) => (
                <tr key={rs.id}>
                  <td className="border px-4 py-2">{rs.name}</td>
                  <td className="border px-4 py-2">{rs.description ?? ''}</td>
                  <td className="border px-4 py-2">{rs?._count?.stories ?? 0} Stories</td>
                  <td className="border px-4 py-2">
                    <Link href={`/admin/rule-sets/${rs.id}`} className="text-blue-600 hover:text-blue-700 hover:underline">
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

export default RuleSetsPage;
