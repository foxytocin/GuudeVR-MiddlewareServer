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
                <ul>
                    {stories.map((story: Story) => (
                        <Link href={`/stories/${story.token}`} key={story.id}>
                            <li key={story.id}>
                                <h2>{story.title}</h2>
                                <p>{story.subtitle}</p>{' '}
                            </li>
                        </Link>
                    ))}
                </ul>
            )}
        </>
    );
}
