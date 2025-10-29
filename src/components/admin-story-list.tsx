'use client';

import { useEffect, useState, type ReactEventHandler, type SyntheticEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { StoryListEntryWithImage } from '@/types';

type AdminStoryListProps = {
    stories: StoryListEntryWithImage[];
};

const transparentPixel = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';

export default function AdminStoryList({ stories }: AdminStoryListProps) {
    const router = useRouter();
    const [items, setItems] = useState<StoryListEntryWithImage[]>(stories);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [summary, setSummary] = useState<{ total: number; successes: number; failed: number } | null>(null);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);
    const [progress, setProgress] = useState<{ total: number; processed: number; successes: number; failed: number }>({ total: 0, processed: 0, successes: 0, failed: 0 });
    const [imageRefreshMap, setImageRefreshMap] = useState<Record<number, number>>({});
    const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

    useEffect(() => {
        setItems(stories);
    }, [stories]);

    const buildImageSrc = (storyId: number) => {
        const bust = imageRefreshMap[storyId];
        return bust ? `/api/stories/${storyId}/logo-image?cb=${bust}` : `/api/stories/${storyId}/logo-image`;
    };

    const handleImageError = (storyId: number): ReactEventHandler<HTMLImageElement> => (event) => {
        setFailedImages((prev) => ({ ...prev, [storyId]: true }));
        event.currentTarget.src = transparentPixel;
    };

    const handleImageLoad = (storyId: number) => (event: SyntheticEvent<HTMLImageElement>) => {
        const img = event.currentTarget;
        if (img.src === transparentPixel) return;
        setFailedImages((prev) => {
            if (!prev[storyId]) return prev;
            const { [storyId]: _ignore, ...rest } = prev;
            return rest;
        });
    };

    const handleGenerateMissing = async () => {
        if (isProcessing) return;
        setError(null);
        setSummary(null);
        setInfoMessage(null);

        const missingStories = items.filter((story) => !story.hasImage);
        if (missingStories.length === 0) {
            setInfoMessage('Alle Stories besitzen bereits ein Bild.');
            return;
        }

        setIsProcessing(true);
        setProgress({ total: missingStories.length, processed: 0, successes: 0, failed: 0 });

        let successes = 0;
        let failed = 0;

        for (let index = 0; index < missingStories.length; index++) {
            const story = missingStories[index];
            try {
                const res = await fetch(`/api/stories/${story.id}/generate-image`, { method: 'POST' });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(typeof data?.error === 'string' ? data.error : 'Generierung fehlgeschlagen');
                }
                successes += 1;
                setItems((prev) => prev.map((item) => (item.id === story.id ? { ...item, hasImage: true } : item)));
                setImageRefreshMap((prev) => ({ ...prev, [story.id]: Date.now() }));
                setFailedImages((prev) => {
                    if (!prev[story.id]) return prev;
                    const { [story.id]: _ignore, ...rest } = prev;
                    return rest;
                });
            } catch (e: any) {
                failed += 1;
                const message = e?.message || 'Unbekannter Fehler';
                setError((prev) => (prev ? `${prev}\n${message}` : message));
            } finally {
                setProgress({ total: missingStories.length, processed: index + 1, successes, failed });
            }
        }

        setSummary({ total: missingStories.length, successes, failed });
        setIsProcessing(false);
        setInfoMessage(failed === 0 ? 'Alle fehlenden Bilder wurden generiert.' : 'Vorgang abgeschlossen. Einige Bilder konnten nicht erzeugt werden.');
        router.refresh();
    };

    const remainingCount = items.reduce((count, story) => count + (story.hasImage ? 0 : 1), 0);

    return (
        <div className="bg-white p-6 sm:p-8 mt-6 rounded shadow-md w-full max-w-6xl overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4">
                <div>
                    <h2 className="text-xl font-semibold m-0">Stories</h2>
                    <p className="text-sm text-slate-600 m-0">Verwalte alle Stories, sieh Vorschaubilder und prüfe fehlende Assets. Noch ohne Bild: {remainingCount}</p>
                </div>
                <button
                    onClick={handleGenerateMissing}
                    disabled={isProcessing}
                    className="self-start sm:self-auto bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-medium px-4 py-2 rounded transition"
                >
                    {isProcessing ? 'Generiere Bilder...' : 'Fehlende Story-Bilder erzeugen'}
                </button>
            </div>
            {error && <p className="text-sm text-red-600 mb-3 whitespace-pre-line">{error}</p>}
            {isProcessing && (
                <p className="text-sm text-slate-600 mb-3">
                    Fortschritt: {progress.processed}/{progress.total} erledigt · Verbleibend: {Math.max(progress.total - progress.processed, 0)} · Erfolgreich: {progress.successes} · Fehlgeschlagen: {progress.failed}
                </p>
            )}
            {summary && (
                <p className="text-sm text-slate-600 mb-3">
                    Erfolgreich: {summary.successes} / {summary.total}
                    {summary.failed > 0 ? ` • Fehlgeschlagen: ${summary.failed}` : ''}
                </p>
            )}
            {infoMessage && <p className="text-sm text-slate-600 mb-3">{infoMessage}</p>}
            <ul className="divide-y divide-slate-200">
                {items.map((story) => (
                    <li key={story.id} className="py-3 flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
                        <div className="flex items-center gap-3 sm:gap-4 md:flex-1 min-w-0 w-full">
                            <div className="w-24 h-16 sm:w-28 sm:h-20 rounded overflow-hidden bg-slate-200 flex items-center justify-center flex-shrink-0">
                                <img
                                    src={buildImageSrc(story.id)}
                                    alt={story.title}
                                    loading="lazy"
                                    onError={handleImageError(story.id)}
                                    onLoad={handleImageLoad(story.id)}
                                    className={`w-full h-full object-cover ${failedImages[story.id] || !story.hasImage ? 'opacity-50' : ''}`}
                                />
                            </div>
                            <div className="min-w-0">
                                <div className="font-medium text-slate-900 truncate">{story.title}</div>
                                <div className="text-xs text-slate-600 truncate">{story.subtitle}</div>
                                <div className="text-xs text-slate-500 truncate">{story.description || 'Keine Beschreibung hinterlegt'}</div>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-start justify-between md:justify-end md:flex-col md:items-end gap-2 text-xs sm:text-sm w-full md:w-auto">
                            <span className="font-mono text-slate-700 text-sm break-words">{story.token}</span>
                            <span className={`${story.hasImage ? 'text-green-600' : 'text-amber-600'}`}>{story.hasImage ? 'Bild vorhanden' : 'Kein Bild'}</span>
                            <Link href={`/stories/${story.token}`} className="text-blue-600 hover:text-blue-700 hover:underline">
                                Zur Detailansicht
                            </Link>
                        </div>
                    </li>
                ))}
                {items.length === 0 && <li className="py-4 text-sm text-slate-600">Keine Stories vorhanden.</li>}
            </ul>
        </div>
    );
}
