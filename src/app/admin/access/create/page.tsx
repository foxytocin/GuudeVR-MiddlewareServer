import { CancleButton } from '@/components/buttons.component';
import { fetchAllLessonData, isLoggedInAsAdmin } from '@/utils/helper';
import { redirect } from 'next/navigation';
import { createNewAccess } from '@/actions/prisma-accesstoken-handler';

import roomlist from '../../../../../roomlist.json';

const generateToken = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let token = '';
    for (let i = 0; i < 5; i++) {
        token += letters.charAt(Math.floor(Math.random() * letters.length));
    }
    return token;
};

// new page to generate new session token
export default async function AccessForm() {
    const admin = await isLoggedInAsAdmin();
    if (!admin) return redirect('/');

    const lessonData = await fetchAllLessonData();

    const handleSubmit = async (values: any) => {
        'use server';

        const name = values.get('name');
        const startDate = values.get('startDate');
        const endDate = values.get('endDate');
        const allowedSessions = parseInt(values.get('allowedSessions'));
        const defaultRoom = values.get('defaultRoom');
        const token = values.get('token');
        const monday = values.get('monday') == 'on' ? true : false;
        const tuesday = values.get('tuesday') == 'on' ? true : false;
        const wednesday = values.get('wednesday') == 'on' ? true : false;
        const thursday = values.get('thursday') == 'on' ? true : false;
        const friday = values.get('friday') == 'on' ? true : false;
        const saturday = values.get('saturday') == 'on' ? true : false;
        const sunday = values.get('sunday') == 'on' ? true : false;

        const lessonId = values.get('lessonId');

        await createNewAccess({ name, startDate, endDate, token, allowedSessions, defaultRoom, monday, tuesday, wednesday, thursday, friday, saturday, sunday }, lessonId).then((success) => {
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
                            <input name="name" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4 w-1/4">
                            <label htmlFor="token" className="block text-sm font-medium text-gray-700">
                                Token
                            </label>
                            <input name="token" defaultValue={generateToken()} placeholder="XXXXX" minLength={5} maxLength={5} required className="mt-1 p-2 border uppercase border-gray-300 rounded w-full" />
                        </div>
                    </div>
                    <div className="flex w-full gap-2">
                        <div className="mb-4 w-1/2">
                            <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">
                                Start Date
                            </label>
                            <input name="startDate" type="date" required defaultValue={new Date().toISOString().substring(0, 10)} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4 w-1/2">
                            <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">
                                End Date
                            </label>
                            <input name="endDate" type="date" required className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>

                    <div className="flex w-full gap-2 justify-between">
                        <div className="mb-4">
                            <label htmlFor="monday" className="block text-sm font-medium text-gray-700">
                                Monday
                            </label>
                            <input name="monday" defaultChecked={true} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="tuesday" className="block text-sm font-medium text-gray-700">
                                Tuesday
                            </label>
                            <input name="tuesday" defaultChecked={true} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="wednesday" className="block text-sm font-medium text-gray-700">
                                Wednesday
                            </label>
                            <input name="wednesday" defaultChecked={true} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="thursday" className="block text-sm font-medium text-gray-700">
                                Thursday
                            </label>
                            <input name="thursday" defaultChecked={true} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="friday" className="block text-sm font-medium text-gray-700">
                                Friday
                            </label>
                            <input name="friday" defaultChecked={true} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="saturday" className="block text-sm font-medium text-gray-700">
                                Saturday
                            </label>
                            <input name="saturday" defaultChecked={true} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="sunday" className="block text-sm font-medium text-gray-700">
                                Sunday
                            </label>
                            <input name="sunday" defaultChecked={true} type="checkbox" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="allowedSessions" className="block text-sm font-medium text-gray-700">
                            Allowed Sessions
                        </label>
                        <input name="allowedSessions" placeholder="Unlimited by default" type="number" min="1" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="defaultRoom" className="block text-sm font-medium text-gray-700">
                            Default Room
                        </label>
                        <select name="defaultRoom" required defaultValue={'Lobby'} className="mt-1 p-2 border border-gray-300 rounded w-full">
                            <option value="Lobby">All Rooms</option>
                            {roomlist?.roomlist.map((room: string) => (
                                <option key={room} value={room}>
                                    {room}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="lessonId" className="block text-sm font-medium text-gray-700">
                            Connect with Lesson
                        </label>
                        <select name="lessonId" id="lessonId" className="mt-1 p-2 border border-gray-300 rounded w-full">
                            <option key="access-none" value="-1">
                                Nicht zugeordnet
                            </option>
                            {lessonData.map((lesson: any) => {
                                return (
                                    <option key={lesson.id} value={lesson.id}>
                                        {lesson.name} von {lesson.user.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 cursor-pointer">
                        Create Access
                    </button>
                    <CancleButton redirectUrl={`/admin`} buttonTitle={'Cancel'} />
                </form>
            </div>
        </div>
    );
}
