import { CancleButton } from '@/components/buttons.component';
import { fetchLessonData, fetchAccessData } from '@/utils/helper';
import { revalidatePath } from 'next/cache';
import { createNewLesson } from '@/actions/prisma-lesson-handler';
import { Lesson, Session } from '@/types';
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/utils/auth';
import { redirect } from 'next/dist/server/api-utils';

export default async function LessonCreateForm() {
    const session: Session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    const lessonData = await fetchLessonData();
    const accessData = await fetchAccessData();

    const handleSubmit = async (values: any) => {
        'use server';

        const name = values.get('name');
        const description = values.get('description');
        const lessonId = values.get('lessonId');
        const accessId = values.get('accessId');

        await createNewLesson({ userId, name, description, lessonId, accessId }).then((success) => {
            if (success) {
                revalidatePath(`/user/lessons`);

                return;
            }

            console.log('Error creating new lesson');
        });
    };

    return (
        <div className="w-full flex justify-center">
            <div className="bg-white p-8 mt-2 mb-20 rounded shadow-md w-full max-w-2xl">
                <h1 className="text-2xl font-semibold mb-6">Create New Lesson</h1>
                <form action={handleSubmit}>
                    <div className="flex w-full gap-2">
                        <div className="mb-4 w-2/3">
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                                Room Name
                            </label>
                            <input name="name" required type="text" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                        <div className="mb-4 w-1/3">
                            <label htmlFor="lessonId" className="block text-sm font-medium text-gray-700">
                                Lesson ID
                            </label>
                            <input name="lessonId" type="text" required placeholder="XXXXX" minLength={6} maxLength={6} className="mt-1 p-2 border border-gray-300 rounded w-full" />
                        </div>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                            Description
                        </label>
                        <input name="description" type="text" className="mt-1 p-2 border border-gray-300 rounded w-full" />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="accessId" className="block text-sm font-medium text-gray-700">
                            Connect Lesson with Access Token
                        </label>
                        <select name="accessId" id="accessId" className="mt-1 p-2 border border-gray-300 rounded w-full">
                            <option key="access-none" value="-1">
                                Nicht zugeordnet
                            </option>
                            {accessData.map((access) => {
                                return (
                                    <option key={access.id} value={access.id}>
                                        {access.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                    <button type="submit" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 cursor-pointer">
                        Create Lesson
                    </button>
                    <CancleButton redirectUrl={`/`} buttonTitle={'Cancel'} buttonColor={'red'} />
                </form>
                <h2 className="text-xl mb-2 mt-8">Existing Lessons</h2>
                <table className="table-auto w-full">
                    <thead>
                        <tr className="text-left">
                            <th>Name</th>
                            <th>Description</th>
                            <th>Lesson ID</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lessonData.map((lesson: Lesson) => {
                            return (
                                <tr key={lesson.id}>
                                    <td>{lesson.name}</td>
                                    <td>{lesson.description}</td>
                                    <td>
                                        <Link key={`link-${lesson.id}`} href={`/lesson/${lesson.id}`}>
                                            {lesson.lessonId}
                                        </Link>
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
