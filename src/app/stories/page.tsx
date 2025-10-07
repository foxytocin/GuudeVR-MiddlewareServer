'use client';

import { useEffect, useState } from 'react';
import { Story } from '@prisma/client';
import Link from 'next/link';

export default function StoriesPage() {
    const [stories, setStories] = useState<Story[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchStories() {
            try {
                const res = await fetch('/api/get-all-stories');
                const data = await res.json();
                setStories(data);
            } catch (error) {
                console.error('Failed to fetch stories:', error);
            } finally {
                setLoading(false);
            }
        }
        fetchStories();
    }, []);

    return (
        <>
            <h1>Stories</h1>
            <p>Welcome to the Stories page!</p>
            {loading ? (
                <p>Loading...</p>
            ) : (
                <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', gap: '0.5rem', listStyle: 'none', padding: 0, margin: 0 }}>
                    {stories.map((story: Story) => (
                        <li key={story.id} className="border border-gray-200 rounded-lg px-4 py-3 bg-white flex items-center justify-between gap-3 hover:shadow-md transition-shadow">
                            <Link href={`/stories/${story.token}`} className="flex-1 text-current">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="text-left">
                                        <h2 className="m-0 text-lg font-bold">{story.title}</h2>
                                        <p className="m-0 text-[0.95rem] text-gray-500">{story.subtitle}</p>
                                    </div>
                                    <div className="border border-gray-200 p-4 ml-3 whitespace-nowrap font-mono text-sm text-gray-700 bg-blue-100">{story.token}</div>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
