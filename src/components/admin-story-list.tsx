'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { StoryListEntryWithImage } from '@/types';
import { Spinner } from '@/components/ui/spinner';

type AdminStoryListProps = {
    stories: StoryListEntryWithImage[];
};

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
    const [query, setQuery] = useState('');

    useEffect(() => {
        setItems(stories);
    }, [stories]);

    const buildLogoSrc = (storyId: number) => {
        const bust = imageRefreshMap[storyId];
        const base = `/api/stories/${storyId}/logo-image?fmt=webp&max=224&q=80`;
        return bust ? `${base}&cb=${bust}` : base;
    };
    const buildEnvSrc = (storyId: number) => {
        const bust = envRefreshMap[storyId];
        const base = `/api/stories/${storyId}/environment-preview?width=320`;
        return bust ? `${base}&cb=${bust}` : base;
    };

    const markBroken = (setter: typeof setFailedImages, storyId: number) => () => setter((prev) => ({ ...prev, [storyId]: true }));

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

    const needle = query.trim().toLowerCase();
    const visible = needle ? items.filter((story) => [story.title, story.subtitle, story.token].some((value) => String(value ?? '').toLowerCase().includes(needle))) : items;

    return (
        <div className="card card-body">
            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="w-full lg:max-w-sm">
                    <label htmlFor="admin-story-search" className="sr-only">
                        Stories durchsuchen
                    </label>
                    <input id="admin-story-search" type="search" className="input mt-0" placeholder="Titel, Untertitel oder Token suchen" value={query} onChange={(e) => setQuery(e.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={handleGenerateMissingLogos} disabled={isProcessingLogos || remainingLogos === 0} className="btn btn-secondary">
                        {isProcessingLogos && <Spinner />}
                        {isProcessingLogos ? 'Erzeuge Logos…' : `Fehlende Logos erzeugen (${remainingLogos})`}
                    </button>
                    <button type="button" onClick={handleGenerateMissingEnvironments} disabled={isProcessingEnvs || remainingEnvs === 0} className="btn btn-secondary">
                        {isProcessingEnvs && <Spinner />}
                        {isProcessingEnvs ? 'Erzeuge Umgebungen…' : `Fehlende Umgebungen erzeugen (${remainingEnvs})`}
                    </button>
                </div>
            </div>
            <div aria-live="polite">
                {error && <p className="notice notice-error mb-3 whitespace-pre-line">{error}</p>}
                {isProcessingLogos && (
                    <p className="mb-2 text-sm text-slate-600">
                        Logos: {progressLogos.processed} von {progressLogos.total} · fehlgeschlagen: {progressLogos.failed}
                    </p>
                )}
                {isProcessingEnvs && (
                    <p className="mb-3 text-sm text-slate-600">
                        Umgebungen: {progressEnvs.processed} von {progressEnvs.total} · fehlgeschlagen: {progressEnvs.failed}
                    </p>
                )}
                {summary && (
                    <p className="mb-3 text-sm text-slate-600">
                        Erfolgreich: {summary.successes} von {summary.total}
                        {summary.failed > 0 ? ` · fehlgeschlagen: ${summary.failed}` : ''}
                    </p>
                )}
                {infoMessage && <p className="mb-3 text-sm text-slate-600">{infoMessage}</p>}
            </div>
            <ul className="divide-y divide-slate-100">
                {visible.map((story) => (
                    <li key={story.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:gap-5">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100">
                                {(story.hasImage || imageRefreshMap[story.id]) && !failedImages[story.id] && <img src={buildLogoSrc(story.id)} alt="" loading="lazy" onError={markBroken(setFailedImages, story.id)} className="h-full w-full object-cover" />}
                            </div>
                            <div className="hidden h-14 w-28 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:block">
                                {(story.hasEnvironment || envRefreshMap[story.id]) && !failedEnvImages[story.id] && <img src={buildEnvSrc(story.id)} alt="" loading="lazy" onError={markBroken(setFailedEnvImages, story.id)} className="h-full w-full object-cover" />}
                            </div>
                            <div className="min-w-0">
                                <div className="truncate font-medium text-slate-900">{story.title}</div>
                                <div className="truncate text-sm text-slate-600">{story.subtitle}</div>
                                <div className="mt-1 flex flex-wrap gap-1.5">
                                    <span className="token text-xs">{story.token}</span>
                                    <span className={`badge ${story.hasImage ? 'badge-success' : 'badge-warning'}`}>{story.hasImage ? 'Logo vorhanden' : 'Logo fehlt'}</span>
                                    <span className={`badge ${story.hasEnvironment ? 'badge-success' : 'badge-warning'}`}>{story.hasEnvironment ? 'Umgebung vorhanden' : 'Umgebung fehlt'}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Link href={`/stories/${story.token}`} className="btn btn-secondary btn-sm" aria-label={`${story.title} öffnen`}>
                                Öffnen
                            </Link>
                            <Link href={`/admin/stories/edit/${story.id}`} className="btn btn-secondary btn-sm" aria-label={`Regeln für ${story.title} zuordnen`}>
                                Regeln zuordnen
                            </Link>
                        </div>
                    </li>
                ))}
                {visible.length === 0 && <li className="py-4 text-sm text-slate-600">{needle ? 'Keine passende Story gefunden.' : 'Keine Stories vorhanden.'}</li>}
            </ul>
        </div>
    );
}
