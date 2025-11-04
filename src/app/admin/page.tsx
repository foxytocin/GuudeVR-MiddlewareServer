import Link from 'next/link';
import { getAllAccessEntries } from '@/actions/prisma-accesstoken-handler';
import { EditAccessTokenFromDbButton } from '@/components/buttons.component';
import { getAllStoriesWithImageFlag } from '@/actions/prisma-lesson-handler';
import AdminStoryList from '@/components/admin-story-list';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { redirect } from 'next/navigation';

const UserPage = async () => {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const tokens = await getAllAccessEntries();
    const stories = (await getAllStoriesWithImageFlag()) ?? [];

    return (
        <>
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">Admin Page</h1>
                    <p>Welcome to Admin Page</p>
                    <div className="mt-6">
                        <Link href="/admin/user/create" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded mr-1 hover:no-underline">
                            Create User
                        </Link>
                        <Link href="/admin/access/create" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded hover:no-underline">
                            Create Access Token
                        </Link>
                        <Link href="/admin/rule-sets" className="bg-purple-500 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded ml-1 hover:no-underline">
                            Manage Rule Sets
                        </Link>
                        <Link href="/admin/stories/manage" className="bg-emerald-500 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded ml-1 hover:no-underline">
                            Manage Stories
                        </Link>
                    </div>
                </div>
            </div>
            <div className="w-full flex justify-center">
                <AdminStoryList stories={stories} />
            </div>
            <div className="w-full flex justify-center">
                <div className="bg-white p-8 mt-2 mb-20 rounded shadow-md w-full max-w-6xl">
                    <h1 className="text-2xl font-semibold mb-6">Access Token List</h1>
                    <div className="overflow-x-auto">
                        <table className="table-auto border-collapse w-full">
                            <thead>
                                <tr className="text-left">
                                    <th className="px-4 py-2 border">Name</th>
                                    <th className="px-4 py-2 border">Start Date</th>
                                    <th className="px-4 py-2 border">End Date</th>
                                    <th className="px-4 py-2 border">Valid Days</th>
                                    <th className="px-4 py-2 border">Token</th>
                                    <th className="px-4 py-2 border">Allowed Sessions</th>
                                    <th className="px-4 py-2 border">Usage Count</th>
                                    <th className="px-4 py-2 border">Default Room</th>
                                    <th className="px-4 py-2 border">Edit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tokens.map((token) => (
                                    <tr key={token.id} className={`${token.startDate > new Date() ? 'bg-orange-300' : token.endDate < new Date() ? 'bg-red-300' : 'bg-green-300'}`}>
                                        <td className="border px-4 py-2">{token.name}</td>
                                        <td className="border px-4 py-2">{token.startDate.toDateString()}</td>
                                        <td className="border px-4 py-2">{token.endDate.toDateString()}</td>
                                        <td className="border px-4 py-2">
                                            {token.monday && token.tuesday && token.wednesday && token.thursday && token.friday && token.saturday && token.sunday ? (
                                                'Always'
                                            ) : (
                                                <>
                                                    {token.monday && 'Monday '}
                                                    {token.tuesday && 'Tuesday '}
                                                    {token.wednesday && 'Wednesday '}
                                                    {token.thursday && 'Thursday '}
                                                    {token.friday && 'Friday '}
                                                    {token.saturday && 'Saturday '}
                                                    {token.sunday && 'Sunday '}
                                                </>
                                            )}
                                        </td>
                                        <td className="border px-4 py-2">{token.token}</td>
                                        <td className="border px-4 py-2">{token.allowedSessions == -1 ? 'Unlimited' : token.allowedSessions}</td>
                                        <td className="border px-4 py-2">{token.usageCount}</td>
                                        <td className="border px-4 py-2">{token.defaultRoom == 'Lobby' ? 'All Rooms' : token.defaultRoom}</td>
                                        <td className="border px-4 py-2">
                                            <EditAccessTokenFromDbButton id={token.id} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
};

export default UserPage;
