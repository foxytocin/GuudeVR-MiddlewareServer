import MyPrismaClient from '@/utils/prisma-client';
import Link from 'next/link';
import { PlusCircleIcon } from '@heroicons/react/24/outline';
import { fetchUserDataFromSession } from '@/utils/helper';

const ImageDetailPage = async ({ params }: { params: { id: number } }) => {
    try {
        const id: number = parseInt(params?.id.toString());

        // check session
        const user = await fetchUserDataFromSession();

        const lesson = await MyPrismaClient().lesson.findUnique({
            where: { id: id, userId: user.id },
            include: { images: true, access: true },
        });

        if (!lesson)
            return (
                <div className="w-full max-w-3xl mx-auto">
                    <h1 className="mb-6">Invalid Data provideds</h1>
                    <p className="font-light">You are not allowed todo this task</p>
                    <div className="w-full flex justify-center mt-16">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={0.6} stroke="currentColor" className="w-32 h-32">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                            />
                        </svg>
                    </div>
                </div>
            );

        return (
            <div className="w-full max-w-3xl mx-auto mb-20">
                <h1>Lesson {lesson.name}</h1>
                <div>
                    <p className="mt-3">Lesson ID</p>
                    <p className="text-2xl font-semibold">{lesson.lessonId}</p>
                    <p className="mt-2">{lesson.description}</p>
                </div>
                <div>
                    <p className="mt-3">Connected to Access Token</p>
                    <p className="text-2xl font-semibold">{lesson?.access?.name ?? 'Keiner Access Token zugeordnet'}</p>
                    <p className="mt-2">{lesson?.access?.token ?? `Session Token: ${lesson?.access?.token}`}</p>
                </div>
                {lesson.images.length < 20 && (
                    <div className="fixed top-20 right-7">
                        <Link href={`/lesson/add/${id}`} className="flex-inline">
                            <PlusCircleIcon className="mx-auto w-12 bg-white hover:bg-gray-100 p-2 rounded-full" />
                        </Link>
                    </div>
                )}
                <div className="grid grid-cols-3 gap-2 flex-wrap mt-6">
                    {lesson.images.map((image) => {
                        return (
                            <div key={image.id}>
                                <Link href={`/image-details/${image.token}`}>
                                    <img className="rounded-md" src={`data:image/png;base64,${image.imageBase64Bytes.toString('base64')}`} alt="fuelsME - Imaginarium - Lesson Image" loading="lazy" />
                                </Link>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    } catch (err: any) {
        return { props: { errors: err.message } };
    }
};

export default ImageDetailPage;
