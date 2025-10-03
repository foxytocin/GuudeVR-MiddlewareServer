import { getAllAccessEntries } from '@/actions/prisma-accesstoken-handler';
import { DeleteAccessTokenFromDbButton } from '@/components/buttons.component';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { redirect } from 'next/navigation';

const SessionPage = async () => {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const tokens = await getAllAccessEntries();

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 mb-20 rounded shadow-md w-full max-w-2xl">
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
                                <th className="px-4 py-2 border">Default Room</th>
                                <th className="px-4 py-2 border">Delete</th>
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
                                    <td className="border px-4 py-2">{token.allowedSessions}</td>
                                    <td className="border px-4 py-2">{token.defaultRoom}</td>
                                    <td className="border px-4 py-2">
                                        <DeleteAccessTokenFromDbButton accessId={token.id} />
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

export default SessionPage;
