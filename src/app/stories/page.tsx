'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Story } from '@prisma/client';
import type { StoryListEntry } from '@/types';
import Link from 'next/link';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';
import { Modal } from '@/components/ui/dialog';
import PageHeader from '@/components/ui/page-header';
import { Skeleton, Spinner } from '@/components/ui/spinner';

export default function StoriesPage() {
    const [stories, setStories] = useState<StoryListEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [query, setQuery] = useState('');
    const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});
    const [title, setTitle] = useState('');
    const [subtitle, setSubtitle] = useState('');
    const [description, setDescription] = useState('');
    const [token, setToken] = useState('');
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const [createSaving, setCreateSaving] = useState(false);
    const [tokenAvailable, setTokenAvailable] = useState<boolean | null>(null);
    const [tokenChecking, setTokenChecking] = useState(false);
    const [onboardingRequired, setOnboardingRequired] = useState<boolean>(false);
    const [imagePreview, setImagePreview] = useState<{ base64: string; mime: string; prompt?: string } | null>(null);
    const [imageGenerating, setImageGenerating] = useState(false);
    const [imageError, setImageError] = useState<string | null>(null);
    const [descriptionGenerating, setDescriptionGenerating] = useState(false);
    const [descriptionError, setDescriptionError] = useState<string | null>(null);
    // RuleSet Auswahl im Erstellungsdialog
    const [ruleSets, setRuleSets] = useState<{ id: number; name: string }[]>([]);
    const [selectedRuleSetId, setSelectedRuleSetId] = useState<number | undefined>(undefined);
    const [ruleSetsLoading, setRuleSetsLoading] = useState(false);
    const [ruleSetsError, setRuleSetsError] = useState<string | null>(null);
    const [currentUser, setCurrentUser] = useState<{ id: number; admin: boolean; teacher: boolean } | null>(null);
    const canCreateStory = !!(currentUser && (currentUser.admin || currentUser.teacher));
    const titleHasContent = title.trim().length > 0;
    const subtitleHasContent = subtitle.trim().length > 0;
    const descriptionHasContent = description.trim().length > 0;

    const fetchStories = useCallback(async () => {
        try {
            const res = await fetch('/api/get-all-stories', { cache: 'no-store' });
            const data = await res.json();
            if (!res.ok || !Array.isArray(data)) throw new Error('Laden fehlgeschlagen');
            setStories(data);
            setLoadFailed(false);
        } catch (error) {
            console.error('Failed to fetch stories:', error);
            setLoadFailed(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStories();
    }, [fetchStories]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch('/api/auth/me', { cache: 'no-store' });
                const data = await res.json();
                if (cancelled) return;
                if (data?.authenticated && data.user) {
                    setCurrentUser({ id: Number(data.user.id), admin: !!data.user.admin, teacher: !!data.user.teacher });
                } else {
                    setCurrentUser(null);
                }
            } catch {
                /* ignore */
            } finally {
                /* ignore */
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!canCreateStory) setCreating(false);
    }, [canCreateStory]);

    // Refresh list when window regains focus (after editing a story)
    useEffect(() => {
        const onFocus = () => fetchStories();
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [fetchStories]);

    function generateToken(len = 6) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        let out = '';
        for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
        return out;
    }

    useEffect(() => {
        if (creating) {
            // Initial Token generieren, wenn noch leer
            setToken((prev) => (prev ? prev : generateToken(6)));
            setDescription('');
            setImagePreview(null);
            setImageError(null);
            setImageGenerating(false);
            setDescriptionGenerating(false);
            setDescriptionError(null);
        } else {
            // Reset bei Abbruch
            setToken('');
            setTokenAvailable(null);
            setTokenChecking(false);
            setOnboardingRequired(false);
            setCreateError(null);
            setTitle('');
            setSubtitle('');
            setDescription('');
            setImagePreview(null);
            setImageError(null);
            setImageGenerating(false);
            setDescriptionGenerating(false);
            setDescriptionError(null);
            setRuleSets([]);
            setSelectedRuleSetId(undefined);
            setRuleSetsError(null);
        }
    }, [creating]);

    // Debounce Token-Check
    useEffect(() => {
        const t = token.toUpperCase().trim();
        if (!creating) return;
        if (!t) {
            setTokenAvailable(null);
            return;
        }
        const valid = /^[A-Z0-9]{6}$/.test(t);
        if (!valid) {
            setTokenAvailable(false);
            return;
        }
        setTokenChecking(true);
        const handle = setTimeout(async () => {
            try {
                const res = await fetch(`/api/stories/check-token/${t}`);
                const data = await res.json();
                setTokenAvailable(Boolean(data?.available));
            } catch {
                setTokenAvailable(false);
            } finally {
                setTokenChecking(false);
            }
        }, 300);
        return () => clearTimeout(handle);
    }, [token, creating]);

    // RuleSets laden, wenn der Create-Dialog geöffnet ist
    useEffect(() => {
        if (!creating) return;
        let cancelled = false;
        (async () => {
            setRuleSetsLoading(true);
            setRuleSetsError(null);
            try {
                const res = await fetch('/api/rule-sets', { cache: 'no-store' });
                const data = await res.json();
                if (cancelled) return;
                const list = Array.isArray(data) ? data : [];
                const mapped = list.map((r: any) => ({ id: Number(r.id), name: String(r.name) }));
                setRuleSets(mapped);
                const def = mapped.find((r) => r.name === DEFAULT_RULESET_NAME) ?? mapped[0];
                setSelectedRuleSetId(def ? def.id : undefined);
            } catch (e: any) {
                if (!cancelled) setRuleSetsError(e?.message || 'Fehler beim Laden der RuleSets');
            } finally {
                if (!cancelled) setRuleSetsLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [creating]);

    async function handleSuggestDescription() {
        if (!canCreateStory) {
            setDescriptionError('Keine Berechtigung, um Beschreibungen zu erstellen.');
            return;
        }
        if (descriptionGenerating) return;
        if (!titleHasContent || !subtitleHasContent) {
            setDescriptionError('Bitte gib Titel und Untertitel an, um eine Beschreibung zu erhalten.');
            return;
        }
        setDescriptionError(null);
        setDescriptionGenerating(true);
        try {
            const res = await fetch('/api/stories/suggest-description', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: title.trim(), subtitle: subtitle.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Vorschlag fehlgeschlagen');
            const suggestion = String(data?.suggestion || '').trim();
            if (!suggestion) throw new Error('Kein Vorschlag erhalten');
            setDescription(suggestion);
            setImagePreview(null);
            setImageError(null);
        } catch (e: any) {
            setDescriptionError(e?.message || 'Fehler bei der Beschreibungserstellung');
        } finally {
            setDescriptionGenerating(false);
        }
    }

    async function handleGenerateStoryImage() {
        if (!canCreateStory) {
            setImageError('Keine Berechtigung zum Generieren von Story-Bildern.');
            return;
        }
        if (imageGenerating) return;
        if (!titleHasContent || !subtitleHasContent) {
            setImageError('Bitte gib Titel und Untertitel an, um ein Bild zu generieren.');
            return;
        }
        if (!descriptionHasContent) {
            setImageError('Bitte gib zuerst eine Beschreibung ein, um ein Bild zu generieren.');
            return;
        }
        const trimmedDescription = description.trim();
        setImageError(null);
        setImageGenerating(true);
        try {
            const res = await fetch('/api/stories/generate-image-preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: title.trim(),
                    subtitle: subtitle.trim(),
                    description: trimmedDescription,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Bildgenerierung fehlgeschlagen');
            const base64 = String(data?.imageBase64 || '');
            const mime = String(data?.imageMimeType || 'image/png');
            if (!base64) throw new Error('Keine Bilddaten erhalten');
            setImagePreview({ base64, mime, prompt: data?.prompt });
        } catch (e: any) {
            setImageError(e?.message || 'Fehler bei der Bildgenerierung');
            setImagePreview(null);
        } finally {
            setImageGenerating(false);
        }
    }

    async function handleCreateStory() {
        if (!canCreateStory) {
            setCreateError('Keine Berechtigung zum Anlegen von Stories.');
            setCreateSaving(false);
            return;
        }
        setCreateError(null);
        setCreateSaving(true);
        try {
            const trimmedTitle = title.trim();
            const trimmedSubtitle = subtitle.trim();
            if (!trimmedTitle || !trimmedSubtitle) {
                throw new Error('Titel und Untertitel sind erforderlich.');
            }
            const res = await fetch('/api/stories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: trimmedTitle,
                    subtitle: trimmedSubtitle,
                    description,
                    token: token.toUpperCase().trim(),
                    onboardingRequired,
                    ...(imagePreview
                        ? {
                              imageBase64: imagePreview.base64,
                              imageMimeType: imagePreview.mime,
                          }
                        : {}),
                    ...(selectedRuleSetId ? { ruleSetId: selectedRuleSetId } : {}),
                }),
            });
            if (res.status === 409) throw new Error('Token bereits vergeben');
            if (!res.ok) throw new Error('Erstellen fehlgeschlagen');
            const created: Story = await res.json();
            setTitle('');
            setSubtitle('');
            setDescription('');
            setToken('');
            setOnboardingRequired(false);
            setImagePreview(null);
            setImageError(null);
            setImageGenerating(false);
            setDescriptionGenerating(false);
            setDescriptionError(null);
            // navigate to new story
            window.location.href = `/stories/${created.token}`;
        } catch (e: any) {
            setCreateError(e.message || 'Fehler beim Erstellen');
        } finally {
            setCreateSaving(false);
        }
    }

    const needle = query.trim().toLowerCase();
    const visibleStories = needle ? stories.filter((story) => [story.title, story.subtitle, story.token].some((value) => String(value ?? '').toLowerCase().includes(needle))) : stories;
    const titleAndSubtitleMissing = !titleHasContent || !subtitleHasContent;
    const saveDisabled = createSaving || imageGenerating || descriptionGenerating || titleAndSubtitleMissing || !token || token.length !== 6 || tokenAvailable === false || tokenChecking;

    return (
        <div className="page">
            <PageHeader
                title="Stories"
                description="Dialogszenarien für das Sprachtraining in der VR-Brille. Öffne eine Story, um ihre Dialogschritte anzusehen oder zu bearbeiten."
                actions={
                    canCreateStory && (
                        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
                            Neue Story anlegen
                        </button>
                    )
                }
            />

            {stories.length > 0 && (
                <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="w-full sm:max-w-sm">
                        <label htmlFor="story-search" className="sr-only">
                            Stories durchsuchen
                        </label>
                        <input id="story-search" type="search" className="input mt-0" placeholder="Titel, Untertitel oder Token suchen" value={query} onChange={(e) => setQuery(e.target.value)} />
                    </div>
                    <p className="text-sm text-slate-500" aria-live="polite">
                        {needle ? `${visibleStories.length} von ${stories.length} Stories` : `${stories.length} Stories`}
                    </p>
                </div>
            )}

            {loading ? (
                <div className="grid gap-3 md:grid-cols-2" role="status">
                    <span className="sr-only">Stories werden geladen…</span>
                    {[0, 1, 2, 3].map((index) => (
                        <Skeleton key={index} className="h-32" />
                    ))}
                </div>
            ) : loadFailed && stories.length === 0 ? (
                <div className="notice notice-error flex flex-wrap items-center justify-between gap-3" role="alert">
                    <span>Die Stories konnten nicht geladen werden.</span>
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                            setLoading(true);
                            void fetchStories();
                        }}
                    >
                        Erneut versuchen
                    </button>
                </div>
            ) : visibleStories.length === 0 ? (
                <div className="card card-body text-center text-slate-600">
                    <p>{needle ? `Keine Story passt zu „${query.trim()}“.` : 'Es gibt noch keine Stories.'}</p>
                    {needle && (
                        <button type="button" className="btn btn-secondary btn-sm mt-3" onClick={() => setQuery('')}>
                            Suche zurücksetzen
                        </button>
                    )}
                </div>
            ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                    {visibleStories.map((story: StoryListEntry & { hasImage?: boolean }) => (
                        <li key={story.id}>
                            <Link href={`/stories/${story.token}`} className="card group flex h-full overflow-hidden transition hover:border-blue-300 hover:no-underline hover:shadow-md focus-visible:ring-2 focus-visible:ring-blue-600">
                                <div className="flex w-28 flex-shrink-0 items-center justify-center overflow-hidden bg-slate-100 sm:w-36">
                                    {story.hasImage !== false && !brokenImages[story.id] ? (
                                        <img
                                            src={`/api/stories/${story.id}/logo-image?fmt=webp&max=320&q=80`}
                                            alt=""
                                            loading="lazy"
                                            onError={() => setBrokenImages((prev) => ({ ...prev, [story.id]: true }))}
                                            className="aspect-square h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <span className="text-3xl font-semibold text-slate-400" aria-hidden="true">
                                            {story.title.trim().charAt(0).toUpperCase()}
                                        </span>
                                    )}
                                </div>
                                <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4">
                                    <div>
                                        <h2 className="break-words text-base font-semibold text-slate-900 sm:text-lg">{story.title}</h2>
                                        <p className="line-clamp-2 break-words text-sm text-slate-600">{story.subtitle}</p>
                                    </div>
                                    <div className="mt-auto flex flex-wrap items-center gap-2">
                                        <span className="token">{story.token}</span>
                                        {story.onboardingRequired && <span className="badge badge-warning">Onboarding Pflicht</span>}
                                    </div>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            <Modal
                open={canCreateStory && creating}
                onClose={() => !createSaving && setCreating(false)}
                title="Neue Story"
                size="lg"
                footer={
                    <>
                        {createError && (
                            <p className="mr-auto text-sm text-red-700" role="alert">
                                {createError}
                            </p>
                        )}
                        <button type="button" className="btn btn-secondary" disabled={createSaving} onClick={() => setCreating(false)}>
                            Abbrechen
                        </button>
                        <button type="button" className="btn btn-primary" disabled={saveDisabled} onClick={handleCreateStory}>
                            {createSaving && <Spinner />}
                            {createSaving ? 'Speichere…' : 'Story anlegen'}
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <div>
                        <label htmlFor="new-story-title" className="label">
                            Titel <span className="text-red-600">*</span>
                        </label>
                        <input
                            id="new-story-title"
                            type="text"
                            required
                            className="input"
                            placeholder="Zum Beispiel: Im Café"
                            value={title}
                            onChange={(e) => {
                                setTitle(e.target.value);
                                if (descriptionError) setDescriptionError(null);
                                if (imageError) setImageError(null);
                            }}
                        />
                    </div>
                    <div>
                        <label htmlFor="new-story-subtitle" className="label">
                            Untertitel <span className="text-red-600">*</span>
                        </label>
                        <input
                            id="new-story-subtitle"
                            type="text"
                            required
                            className="input"
                            placeholder="Worum geht es in einem Satz?"
                            value={subtitle}
                            onChange={(e) => {
                                setSubtitle(e.target.value);
                                if (descriptionError) setDescriptionError(null);
                                if (imageError) setImageError(null);
                            }}
                        />
                    </div>
                    <div>
                        <label htmlFor="new-story-description" className="label">
                            Beschreibung
                        </label>
                        <textarea
                            id="new-story-description"
                            className="input min-h-[120px]"
                            value={description}
                            onChange={(e) => {
                                setDescription(e.target.value);
                                if (descriptionError) setDescriptionError(null);
                                if (imageError) setImageError(null);
                            }}
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSuggestDescription} disabled={descriptionGenerating || titleAndSubtitleMissing}>
                                {descriptionGenerating && <Spinner />}
                                {descriptionGenerating ? 'Erstelle Vorschlag…' : 'Beschreibung mit KI vorschlagen'}
                            </button>
                            {titleAndSubtitleMissing && <span className="text-xs text-slate-500">Dafür sind Titel und Untertitel nötig.</span>}
                            {descriptionError && <span className="text-xs text-red-700">{descriptionError}</span>}
                        </div>
                    </div>
                    <div>
                        <span className="label">Logo</span>
                        {imagePreview && <img src={`data:${imagePreview.mime};base64,${imagePreview.base64}`} alt="Vorschau des erzeugten Logos" className="mt-1 h-48 w-48 rounded-lg border border-slate-200 object-cover" />}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={handleGenerateStoryImage} disabled={imageGenerating || descriptionGenerating || titleAndSubtitleMissing || !descriptionHasContent}>
                                {imageGenerating && <Spinner />}
                                {imageGenerating ? 'Erzeuge Logo…' : imagePreview ? 'Neu erzeugen' : 'Logo mit KI erzeugen'}
                            </button>
                            {imagePreview && (
                                <button
                                    type="button"
                                    className="btn btn-danger-quiet btn-sm"
                                    onClick={() => {
                                        setImagePreview(null);
                                        setImageError(null);
                                    }}
                                >
                                    Logo entfernen
                                </button>
                            )}
                            {!descriptionHasContent && <span className="text-xs text-slate-500">Dafür ist eine Beschreibung nötig.</span>}
                            {imageError && <span className="text-xs text-red-700">{imageError}</span>}
                        </div>
                    </div>
                    <div>
                        <label htmlFor="new-story-ruleset" className="label">
                            Regel-Set
                        </label>
                        <select id="new-story-ruleset" className="input" value={selectedRuleSetId ?? ''} onChange={(e) => setSelectedRuleSetId(e.target.value ? Number(e.target.value) : undefined)} disabled={ruleSetsLoading || !!ruleSetsError}>
                            {ruleSets.length === 0 ? (
                                <option value="">{ruleSetsError ? 'Fehler beim Laden' : 'Lade Regel-Sets…'}</option>
                            ) : (
                                ruleSets.map((rs) => (
                                    <option key={rs.id} value={rs.id}>
                                        {rs.name}
                                    </option>
                                ))
                            )}
                        </select>
                        <p className="hint">Legt fest, wie die KI Antworten bewertet. Standard ist „{DEFAULT_RULESET_NAME}“.</p>
                    </div>
                    <div>
                        <label htmlFor="new-story-token" className="label">
                            Zugangstoken
                        </label>
                        <div className="mt-1 flex gap-2">
                            <input id="new-story-token" type="text" className="input mt-0 font-mono uppercase tracking-wider" value={token} maxLength={6} onChange={(e) => setToken(e.target.value.toUpperCase())} aria-describedby="new-story-token-status" />
                            <button type="button" className="btn btn-secondary" onClick={() => setToken(generateToken(6))}>
                                Neu würfeln
                            </button>
                        </div>
                        <p id="new-story-token-status" className="mt-1 text-xs" aria-live="polite">
                            {tokenChecking && <span className="text-slate-600">Prüfe Verfügbarkeit…</span>}
                            {!tokenChecking && token.length === 6 && tokenAvailable === true && <span className="text-emerald-700">Token ist verfügbar.</span>}
                            {!tokenChecking && token && token.length !== 6 && <span className="text-red-700">Das Token muss genau 6 Zeichen haben.</span>}
                            {!tokenChecking && token.length === 6 && tokenAvailable === false && <span className="text-red-700">Dieses Token ist nicht verfügbar.</span>}
                        </p>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={onboardingRequired} onChange={(e) => setOnboardingRequired(e.target.checked)} />
                        Onboarding ist Pflicht
                    </label>
                </div>
            </Modal>
        </div>
    );
}
