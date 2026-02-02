import { getAccessTokenByToken, updateAccessToken } from '@/actions/prisma-accesstoken-handler';
import { CancleButton, DeleteAccessTokenFromDbButton } from '@/components/buttons.component';
import { isLoggedInAsAdmin } from '@/utils/helper';
import { redirect } from 'next/navigation';

export default async function EditAccessToken({ params }: { params: Promise<{ token: string }> }) {
    const resolvedParams = await params;
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const tokenInfos = await getAccessTokenByToken(resolvedParams?.token.toString());

    const handleSubmit = async (values: any) => {
        'use server';

        const id = tokenInfos.id; // ID is not allowed to be changed
        const token = tokenInfos.token; // Token is not allowed to be changed

        const name = values.get('name');
        const startDate = values.get('startDate');
        const endDate = values.get('endDate');
        const allowedSessions = parseInt(values.get('allowedSessions'));
        const defaultRoom = values.get('defaultRoom');
        const monday = values.get('monday') == 'on' ? true : false;
        const tuesday = values.get('tuesday') == 'on' ? true : false;
        const wednesday = values.get('wednesday') == 'on' ? true : false;
        const thursday = values.get('thursday') == 'on' ? true : false;
        const friday = values.get('friday') == 'on' ? true : false;
        const saturday = values.get('saturday') == 'on' ? true : false;
        const sunday = values.get('sunday') == 'on' ? true : false;

        await updateAccessToken({ id, name, startDate, endDate, token, allowedSessions, defaultRoom, monday, tuesday, wednesday, thursday, friday, saturday, sunday }).then((success) => {
            if (success) return redirect(`/admin`);
        });
    };

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 mb-20 rounded shadow-md w-full max-w-2xl">
                <h1 className="text-2xl font-semibold mb-6">New Access Token</h1>
                <form action={handleSubmit}>
                    <div className="flex w-full gap-2">
                        <div className="mb-4 w-3/4">
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                                Name
                            </label>
                            <input name="name" required defaultValue={tokenInfos.name} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4 w-1/4">
                            <label htmlFor="token" className="block text-sm font-medium text-gray-700">
                                Token
                            </label>
                            <input name="token" disabled defaultValue={tokenInfos.token} required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>
                    <div className="flex w-full gap-2">
                        <div className="mb-4 w-1/2">
                            <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">
                                Start Date
                            </label>
                            <input name="startDate" type="date" required defaultValue={tokenInfos.startDate.toISOString().substring(0, 10)} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4 w-1/2">
                            <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">
                                End Date
                            </label>
                            <input name="endDate" type="date" required defaultValue={tokenInfos.endDate.toISOString().substring(0, 10)} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>

                    <div className="flex w-full gap-2 justify-between">
                        <div className="mb-4">
                            <label htmlFor="monday" className="block text-sm font-medium text-gray-700">
                                Monday
                            </label>
                            <input name="monday" defaultChecked={tokenInfos.monday} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="tuesday" className="block text-sm font-medium text-gray-700">
                                Tuesday
                            </label>
                            <input name="tuesday" defaultChecked={tokenInfos.thursday} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="wednesday" className="block text-sm font-medium text-gray-700">
                                Wednesday
                            </label>
                            <input name="wednesday" defaultChecked={tokenInfos.wednesday} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="thursday" className="block text-sm font-medium text-gray-700">
                                Thursday
                            </label>
                            <input name="thursday" defaultChecked={tokenInfos.thursday} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="friday" className="block text-sm font-medium text-gray-700">
                                Friday
                            </label>
                            <input name="friday" defaultChecked={tokenInfos.friday} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="saturday" className="block text-sm font-medium text-gray-700">
                                Saturday
                            </label>
                            <input name="saturday" defaultChecked={tokenInfos.saturday} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="sunday" className="block text-sm font-medium text-gray-700">
                                Sunday
                            </label>
                            <input name="sunday" defaultChecked={tokenInfos.sunday} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="allowedSessions" className="block text-sm font-medium text-gray-700">
                            Allowed Sessions
                        </label>
                        <input name="allowedSessions" defaultValue={tokenInfos.allowedSessions == -1 ? '' : tokenInfos.allowedSessions} placeholder="Unlimited by default" type="number" min="1" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="defaultRoom" className="block text-sm font-medium text-gray-700">
                            Default Room
                        </label>
                        <select name="defaultRoom" required defaultValue={tokenInfos.defaultRoom} className="mt-1 p-2 border border-gray-300 rounded w-full">
                            <option value="Lobby">All Rooms</option>
                            <option value="Imaginarium">Imaginarium</option>
                            <option value="Teambuilding">Teambuilding</option>
                            <option value="Hexadome">Hexadome</option>
                            <option value="GeoVR">GeoVR</option>
                            <option value="Planspiel">Planspiel</option>
                        </select>
                    </div>
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 cursor-pointer">
                        Update Access
                    </button>
                    <CancleButton redirectUrl={`/admin`} buttonTitle={'Cancel'} />
                    <DeleteAccessTokenFromDbButton id={tokenInfos.id} />
                </form>
            </div>
        </div>
    );
}
