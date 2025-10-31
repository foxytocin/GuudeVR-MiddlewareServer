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
    const [isProcessingLogos, setIsProcessingLogos] = useState(false);
    const [isProcessingEnvs, setIsProcessingEnvs] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [summary, setSummary] = useState<{ total: number; successes: number; failed: number } | null>(null);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);
    const [progressLogos, setProgressLogos] = useState<{ total: number; processed: number; successes: number; failed: number }>({ total: 0, processed: 0, successes: 0, failed: 0 });
    const [progressEnvs, setProgressEnvs] = useState<{ total: number; processed: number; successes: number; failed: number }>({ total: 0, processed: 0, successes: 0, failed: 0 });
    const [imageRefreshMap, setImageRefreshMap] = useState<Record<number, number>>({});
    const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
    const [envRefreshMap, setEnvRefreshMap] = useState<Record<number, number>>({});
    const [failedEnvImages, setFailedEnvImages] = useState<Record<number, boolean>>({});

    useEffect(() => {
        setItems(stories);
    }, [stories]);

    const buildLogoSrc = (storyId: number) => {
        const bust = imageRefreshMap[storyId];
        return bust ? `/api/stories/${storyId}/logo-image?cb=${bust}` : `/api/stories/${storyId}/logo-image`;
    };
    const buildEnvSrc = (storyId: number) => {
        const bust = envRefreshMap[storyId];
        const base = `/api/stories/${storyId}/environment-image?fmt=jpeg&max=640&q=80`;
        return bust ? `${base}&cb=${bust}` : base;
    };

    const handleLogoError = (storyId: number): ReactEventHandler<HTMLImageElement> => (event) => {
        setFailedImages((prev) => ({ ...prev, [storyId]: true }));
        event.currentTarget.src = transparentPixel;
    };
    const handleEnvError = (storyId: number): ReactEventHandler<HTMLImageElement> => (event) => {
        setFailedEnvImages((prev) => ({ ...prev, [storyId]: true }));
        event.currentTarget.src = transparentPixel;
    };

    const handleLogoLoad = (storyId: number) => (event: SyntheticEvent<HTMLImageElement>) => {
        const img = event.currentTarget;
        if (img.src === transparentPixel) return;
        setFailedImages((prev) => {
            if (!prev[storyId]) return prev;
            const { [storyId]: _ignore, ...rest } = prev;
            return rest;
        });
    };
    const handleEnvLoad = (storyId: number) => (event: SyntheticEvent<HTMLImageElement>) => {
        const img = event.currentTarget;
        if (img.src === transparentPixel) return;
        setFailedEnvImages((prev) => {
            if (!prev[storyId]) return prev;
            const { [storyId]: _ignore, ...rest } = prev;
            return rest;
        });
    };

    const handleGenerateMissingLogos = async () => {
        if (isProcessingLogos) return;
        setError(null);
        setSummary(null);
        setInfoMessage(null);

        const missing = items.filter((story) => !story.hasImage);
        if (missing.length === 0) {
            setInfoMessage('Alle Stories besitzen bereits ein Logo.');
            return;
        }

        setIsProcessingLogos(true);
        setProgressLogos({ total: missing.length, processed: 0, successes: 0, failed: 0 });

        let successes = 0;
        let failed = 0;

        for (let index = 0; index < missing.length; index++) {
            const story = missing[index];
            try {
                const res = await fetch(`/api/stories/${story.id}/generate-image`, { method: 'POST' });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(typeof data?.error === 'string' ? data.error : 'Generierung fehlgeschlagen');
                successes += 1;
                setItems((prev) => prev.map((it) => (it.id === story.id ? { ...it, hasImage: true } : it)));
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
                setProgressLogos({ total: missing.length, processed: index + 1, successes, failed });
            }
        }

        setSummary({ total: missing.length, successes, failed });
        setIsProcessingLogos(false);
        setInfoMessage(failed === 0 ? 'Alle fehlenden Logos wurden generiert.' : 'Vorgang abgeschlossen. Einige Logos konnten nicht erzeugt werden.');
        router.refresh();
    };

    const handleGenerateMissingEnvironments = async () => {
        if (isProcessingEnvs) return;
        setError(null);
        setSummary(null);
        setInfoMessage(null);

        const missing = items.filter((story) => !story.hasEnvironment);
        if (missing.length === 0) {
            setInfoMessage('Alle Stories besitzen bereits ein Umgebungsbild.');
            return;
        }

        setIsProcessingEnvs(true);
        setProgressEnvs({ total: missing.length, processed: 0, successes: 0, failed: 0 });

        let successes = 0;
        let failed = 0;
        for (let index = 0; index < missing.length; index++) {
            const story = missing[index];
            try {
                const res = await fetch(`/api/stories/${story.id}/generate-environment`, { method: 'POST' });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(typeof data?.error === 'string' ? data.error : 'Generierung fehlgeschlagen');
                successes += 1;
                setItems((prev) => prev.map((it) => (it.id === story.id ? { ...it, hasEnvironment: true } : it)));
                setEnvRefreshMap((prev) => ({ ...prev, [story.id]: Date.now() }));
                setFailedEnvImages((prev) => {
                    if (!prev[story.id]) return prev;
                    const { [story.id]: _ignore, ...rest } = prev;
                    return rest;
                });
            } catch (e: any) {
                failed += 1;
                const message = e?.message || 'Unbekannter Fehler';
                setError((prev) => (prev ? `${prev}\n${message}` : message));
            } finally {
                setProgressEnvs({ total: missing.length, processed: index + 1, successes, failed });
            }
        }

        setSummary({ total: missing.length, successes, failed });
        setIsProcessingEnvs(false);
        setInfoMessage(failed === 0 ? 'Alle fehlenden Umgebungsbilder wurden generiert.' : 'Vorgang abgeschlossen. Einige Umgebungsbilder konnten nicht erzeugt werden.');
        router.refresh();
    };

    const remainingLogos = items.reduce((count, story) => count + (story.hasImage ? 0 : 1), 0);
    const remainingEnvs = items.reduce((count, story) => count + (story.hasEnvironment ? 0 : 1), 0);

    return (
        <div className="bg-white p-6 sm:p-8 mt-6 rounded shadow-md w-full max-w-6xl overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4">
                <div>
                    <h2 className="text-xl font-semibold m-0">Stories</h2>
                    <p className="text-sm text-slate-600 m-0">Verwalte alle Stories, sieh Vorschaubilder und prüfe fehlende Assets. Ohne Logo: {remainingLogos} · Ohne Umgebung: {remainingEnvs}</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleGenerateMissingLogos} disabled={isProcessingLogos} className="self-start sm:self-auto bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-medium px-4 py-2 rounded transition">
                        {isProcessingLogos ? 'Generiere Logos...' : 'Logo mit KI erstellen'}
                    </button>
                    <button onClick={handleGenerateMissingEnvironments} disabled={isProcessingEnvs} className="self-start sm:self-auto bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-medium px-4 py-2 rounded transition">
                        {isProcessingEnvs ? 'Generiere Umgebungen...' : 'Umgebungsbilder mit KI erstellen'}
                    </button>
                </div>
            </div>
            {error && <p className="text-sm text-red-600 mb-3 whitespace-pre-line">{error}</p>}
            {isProcessingLogos && (
                <p className="text-sm text-slate-600 mb-2">Logos: {progressLogos.processed}/{progressLogos.total} · Verbleibend: {Math.max(progressLogos.total - progressLogos.processed, 0)} · Erfolgreich: {progressLogos.successes} · Fehlgeschlagen: {progressLogos.failed}</p>
            )}
            {isProcessingEnvs && (
                <p className="text-sm text-slate-600 mb-3">Umgebungen: {progressEnvs.processed}/{progressEnvs.total} · Verbleibend: {Math.max(progressEnvs.total - progressEnvs.processed, 0)} · Erfolgreich: {progressEnvs.successes} · Fehlgeschlagen: {progressEnvs.failed}</p>
            )}
            {summary && <p className="text-sm text-slate-600 mb-3">Erfolgreich: {summary.successes} / {summary.total}{summary.failed > 0 ? ` · Fehlgeschlagen: ${summary.failed}` : ''}</p>}
            {infoMessage && <p className="text-sm text-slate-600 mb-3">{infoMessage}</p>}
            <ul className="divide-y divide-slate-200">
                {items.map((story) => (
                    <li key={story.id} className="py-3 flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
                        <div className="flex items-center gap-3 sm:gap-4 md:flex-1 min-w-0 w-full">
                            <div className="w-24 h-16 sm:w-28 sm:h-20 rounded overflow-hidden bg-slate-200 flex items-center justify-center flex-shrink-0">
                                <img src={buildLogoSrc(story.id)} alt={`${story.title} Logo`} loading="lazy" onError={handleLogoError(story.id)} onLoad={handleLogoLoad(story.id)} className={`w-full h-full object-cover ${failedImages[story.id] || !story.hasImage ? 'opacity-50' : ''}`} />
                            </div>
                            <div className="hidden sm:block w-36 h-20 rounded overflow-hidden bg-slate-200 flex items-center justify-center flex-shrink-0">
                                <img src={buildEnvSrc(story.id)} alt={`${story.title} Umgebung`} loading="lazy" onError={handleEnvError(story.id)} onLoad={handleEnvLoad(story.id)} className={`w-full h-full object-cover ${failedEnvImages[story.id] || !story.hasEnvironment ? 'opacity-50' : ''}`} />
                            </div>
                            <div className="min-w-0">
                                <div className="font-medium text-slate-900 truncate">{story.title}</div>
                                <div className="text-xs text-slate-600 truncate">{story.subtitle}</div>
                                <div className="text-xs text-slate-500 truncate">{story.description || 'Keine Beschreibung hinterlegt'}</div>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-start justify-between md:justify-end md:flex-col md:items-end gap-2 text-xs sm:text-sm w-full md:w-auto">
                            <span className="font-mono text-slate-700 text-sm break-words">{story.token}</span>
                            <span className={`${story.hasImage ? 'text-green-600' : 'text-amber-600'}`}>{story.hasImage ? 'Logo vorhanden' : 'Kein Logo'}</span>
                            <span className={`${story.hasEnvironment ? 'text-green-600' : 'text-amber-600'}`}>{story.hasEnvironment ? 'Umgebung vorhanden' : 'Keine Umgebung'}</span>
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
