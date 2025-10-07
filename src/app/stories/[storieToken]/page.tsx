'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Story, StoryItem } from '@prisma/client';

type PageProps = {
    params: { storieToken: string };
};

export default function StoryPage({ params }: PageProps) {
    const { storieToken } = params;
    const router = useRouter();

    const [story, setStory] = useState<Story | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        async function load() {
            setLoading(true);
            setError(null);
            try {
                const res = await fetch(`/api/get-story-by-token/${storieToken}`, { cache: 'no-store' });
                if (res.status === 404) {
                    if (!cancelled) setStory(null);
                    return;
                }
                if (!res.ok) throw new Error('Failed to load story');
                const data: Story = await res.json();

                console.log(data);

                if (!cancelled) setStory(data);
            } catch (e: any) {
                if (!cancelled) setError(e.message || 'Error');
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        load();
        return () => {
            cancelled = true;
        };
    }, [storieToken]);

    if (loading) {
        return (
            <main className="mx-auto max-w-4xl p-6">
                <p className="text-sm text-gray-500">Loading story...</p>
            </main>
        );
    }

    if (error) {
        return (
            <main className="mx-auto max-w-4xl p-6">
                <p className="text-sm text-red-500">Error: {error}</p>
                <button className="mt-4 rounded bg-gray-200 px-3 py-1 text-sm" onClick={() => router.refresh()}>
                    Retry
                </button>
            </main>
        );
    }

    if (!story) {
        return (
            <main className="mx-auto max-w-4xl p-6">
                <p className="text-sm text-gray-500">Story not found.</p>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-4xl p-6 space-y-8">
            <header>
                <h1 className="text-3xl font-semibold">{story.title}</h1>
                {story.subtitle && <p className="mt-2 text-gray-600">{story.subtitle}</p>}
                <div className="mt-3 text-xs text-gray-400">
                    {story.createdAt && <span>Created: {new Date(story.createdAt).toLocaleString()}</span>}
                    {story.updatedAt && <span className="ml-3">Updated: {new Date(story.updatedAt).toLocaleString()}</span>}
                </div>
            </header>

            <section>
                <h2 className="text-xl font-medium mb-4">Items</h2>
                {(!story.storyItems || story.storyItems.length === 0) && <p className="text-sm text-gray-500">No items in this story.</p>}
                <ol className="space-y-4">
                    {story.storyItems.map((item: StoryItem) => (
                        <li key={item.id} className="rounded border p-5 bg-white shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                <span className="font-semibold text-gray-800">{item.title || item.subtitle || `Item #${item.orderNumber}`}</span>
                                <span className="text-[11px] rounded bg-gray-100 px-2 py-0.5 text-gray-500">Order {item.orderNumber}</span>
                            </div>

                            {/* Instruction & Expected Result (highlighted, back-to-back) */}
                            {item.instructionText && (
                                <div className="mt-2 rounded border border-indigo-200 bg-indigo-50 p-3">
                                    <div className="text-[10px] font-semibold uppercase tracking-wide text-indigo-600 mb-1">Instruction</div>
                                    <p className="text-sm text-indigo-900 whitespace-pre-line">{item.instructionText}</p>
                                </div>
                            )}
                            {item.talkToAssistantExpectedResult && (
                                <div className="mt-2 rounded border border-purple-200 bg-purple-50 p-3">
                                    <div className="text-[10px] font-semibold uppercase tracking-wide text-purple-600 mb-1">Expected Result</div>
                                    <p className="text-sm text-purple-900 whitespace-pre-line">{item.talkToAssistantExpectedResult}</p>
                                </div>
                            )}

                            {/* Grouped feedback block */}
                            {(item.successText || item.helpText || item.errorText) && (
                                <div className="mt-4 rounded border border-gray-200 bg-gray-50 p-4 space-y-2">
                                    <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Feedback</div>
                                    {item.successText && (
                                        <p className="text-sm">
                                            <span className="font-medium text-green-600">Success: </span>
                                            <span className="text-gray-700 whitespace-pre-line">{item.successText}</span>
                                        </p>
                                    )}
                                    {item.helpText && (
                                        <p className="text-sm">
                                            <span className="font-medium text-blue-600">Help: </span>
                                            <span className="text-gray-700 whitespace-pre-line">{item.helpText}</span>
                                        </p>
                                    )}
                                    {item.errorText && (
                                        <p className="text-sm">
                                            <span className="font-medium text-red-600">Error: </span>
                                            <span className="text-gray-700 whitespace-pre-line">{item.errorText}</span>
                                        </p>
                                    )}
                                </div>
                            )}

                            {item.createdAt && <div className="mt-4 text-[10px] text-gray-400">Created: {new Date(item.createdAt).toLocaleString()}</div>}
                        </li>
                    ))}
                </ol>
            </section>
        </main>
    );
}

// Still force dynamic if you rely on live data
export const dynamic = 'force-dynamic';
