'use client';

import { useCallback, useEffect, useState, type ReactEventHandler } from 'react';
import type { Story } from '@prisma/client';
import type { StoryListEntry } from '@/types';
import Link from 'next/link';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';

export default function StoriesPage() {
    const [stories, setStories] = useState<StoryListEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState('');
    const [subtitle, setSubtitle] = useState('');
    const [description, setDescription] = useState('');
    const [token, setToken] = useState('');
    const [creating, setCreating] = useState(false);
    const [createModalIn, setCreateModalIn] = useState(false);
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
    const transparentPixel = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';

    const fetchStories = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/get-all-stories', { cache: 'no-store' });
            const data = await res.json();
            setStories(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Failed to fetch stories:', error);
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
            setCreateModalIn(false);
            requestAnimationFrame(() => setCreateModalIn(true));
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
            setCreateModalIn(false);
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

    const handleCardImageError: ReactEventHandler<HTMLImageElement> = (event) => {
        const img = event.currentTarget;
        if (img.dataset.fallback === 'true') return;
        img.dataset.fallback = 'true';
        img.src = transparentPixel;
        img.classList.add('opacity-40', 'object-contain', 'bg-slate-100');
    };

    return (
        <div className="max-w-6xl mx-auto px-3 sm:px-4">
            <h1>Stories</h1>
            <p>Welcome to the Stories page!</p>
            <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-white">
                {canCreateStory ? (
                    <button className="text-sm rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700 transition" onClick={() => setCreating(true)}>
                        Neue Story anlegen
                    </button>
                ) : (
                    <p className="text-sm text-slate-600">Story-Erstellung ist nur für Teacher oder Admin möglich.</p>
                )}
            </div>
            {canCreateStory && creating && (
                <div
                    className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 transition-opacity duration-200 ${createModalIn ? 'opacity-100 bg-black/40' : 'opacity-0 bg-black/0'}`}
                    onClick={() => {
                        setCreateModalIn(false);
                        window.setTimeout(() => setCreating(false), 200);
                    }}
                >
                    <div
                        className={`relative w-full max-w-2xl rounded-none sm:rounded-lg bg-white p-4 sm:p-6 shadow-2xl transform transition-all duration-200 ease-out max-h-[85vh] overflow-y-auto ${createModalIn ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="text-sm font-semibold mb-3">Neue Story</div>
                        <div className="mt-2">
                            <div className="text-xs text-gray-600 font-medium mb-1">Rule-Set für diese Story</div>
                            <select
                                className="w-full rounded border border-gray-300 text-sm h-10 px-3"
                                value={selectedRuleSetId ?? ''}
                                onChange={(e) => setSelectedRuleSetId(e.target.value ? Number(e.target.value) : undefined)}
                                disabled={ruleSetsLoading || !!ruleSetsError}
                            >
                                {ruleSets.length === 0 ? (
                                    <option value="">{ruleSetsError ? 'Fehler beim Laden' : 'Lade Rule-Sets...'}</option>
                                ) : (
                                    ruleSets.map((rs) => (
                                        <option key={rs.id} value={rs.id}>
                                            {rs.name}
                                        </option>
                                    ))
                                )}
                            </select>
                            <p className="text-[11px] text-slate-500 mt-1">Standard ist das "{DEFAULT_RULESET_NAME}" Set. Du kannst ein anderes vorhandenes Set auswählen.</p>
                        </div>
                        <div className="space-y-2">
                            <div className="space-y-1">
                                <div className="text-xs text-gray-600 font-medium">Titel</div>
                                <input
                                    type="text"
                                    required
                                    className={`w-full rounded text-sm h-12 px-3 border ${!titleHasContent ? 'border-red-400 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'}`}
                                    placeholder="Titel der Story"
                                    value={title}
                                    onChange={(e) => {
                                        setTitle(e.target.value);
                                        if (descriptionError) setDescriptionError(null);
                                        if (imageError) setImageError(null);
                                    }}
                                />
                            </div>
                            <div className="space-y-1">
                                <div className="text-xs text-gray-600 font-medium">Untertitel</div>
                                <input
                                    type="text"
                                    required
                                    className={`w-full rounded text-sm h-12 px-3 border ${!subtitleHasContent ? 'border-red-400 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'}`}
                                    placeholder="Untertitel der Story"
                                    value={subtitle}
                                    onChange={(e) => {
                                        setSubtitle(e.target.value);
                                        if (descriptionError) setDescriptionError(null);
                                        if (imageError) setImageError(null);
                                    }}
                                />
                            </div>
                            <div className="rounded border border-dashed border-gray-300 bg-gray-50 p-3 space-y-3">
                                <textarea
                                    className="w-full rounded border border-gray-300 text-sm min-h-[120px] px-3 py-3 bg-white"
                                    placeholder="Beschreibung der Story"
                                    value={description}
                                    onChange={(e) => {
                                        setDescription(e.target.value);
                                        if (descriptionError) setDescriptionError(null);
                                        if (imageError) setImageError(null);
                                    }}
                                />
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                                    <button
                                        type="button"
                                        onClick={handleSuggestDescription}
                                        disabled={descriptionGenerating || !titleHasContent || !subtitleHasContent}
                                        className={`inline-flex items-center justify-center rounded px-3 py-2 transition ${
                                            descriptionGenerating ? 'bg-amber-500 text-white cursor-wait' : !titleHasContent || !subtitleHasContent ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                                        }`}
                                    >
                                        {descriptionGenerating ? 'Erstelle Vorschlag...' : 'Beschreibung mit KI erstellen'}
                                    </button>
                                    {descriptionError && <span className="text-red-600">{descriptionError}</span>}
                                    {!descriptionError && descriptionGenerating && <span className="text-slate-600">Die KI formuliert einen Vorschlag...</span>}
                                </div>
                                {!descriptionError && !descriptionGenerating && (!titleHasContent || !subtitleHasContent) && <span className="text-xs text-slate-500">Bitte gib Titel und Untertitel ein, um einen Vorschlag zu erhalten.</span>}
                            </div>
                            <div className="rounded border border-dashed border-gray-300 bg-gray-50 p-3 space-y-3">
                                <div className="w-full h-48 bg-white border border-gray-200 rounded flex items-center justify-center overflow-hidden">
                                    {imagePreview ? (
                                        <img src={`data:${imagePreview.mime};base64,${imagePreview.base64}`} alt="Generierte Vorschau" className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="text-xs text-gray-500 text-center px-4">Noch kein Bild generiert. Beschreibe die Story und klicke anschließend auf &quot;Logo mit KI erstellen&quot;.</span>
                                    )}
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <button
                                        type="button"
                                        onClick={handleGenerateStoryImage}
                                        disabled={imageGenerating || descriptionGenerating || !titleHasContent || !subtitleHasContent || !descriptionHasContent}
                                        className={`text-xs rounded px-3 py-2 transition ${
                                            imageGenerating ? 'bg-blue-400 text-white cursor-wait' : descriptionGenerating || !titleHasContent || !subtitleHasContent || !descriptionHasContent ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'
                                        }`}
                                    >
                                        {imageGenerating ? 'Generiere...' : imagePreview ? 'Neu generieren' : 'Logo mit KI erstellen'}
                                    </button>
                                    {imagePreview && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setImagePreview(null);
                                                setImageError(null);
                                            }}
                                            className="text-xs rounded px-3 py-2 bg-gray-200 text-gray-700 hover:bg-gray-300 transition"
                                        >
                                            Bild entfernen
                                        </button>
                                    )}
                                </div>
                                {imageError && <p className="text-xs text-red-600">{imageError}</p>}
                                {!imageError && (!titleHasContent || !subtitleHasContent) && <p className="text-xs text-slate-500">Titel und Untertitel sind erforderlich, um ein Bild zu generieren.</p>}
                                {!imageError && imagePreview?.prompt && <p className="text-[11px] text-slate-500">Prompt: {imagePreview.prompt}</p>}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4">
                                <div>
                                    <div className="block text-xs text-gray-600">Zugangstoken für die Story</div>
                                    <div className="flex items-center gap-2">
                                        <input type="text" className="flex-1 rounded border border-gray-300 text-sm tracking-wider uppercase h-12 px-3" placeholder="TOKEN" value={token} maxLength={6} onChange={(e) => setToken(e.target.value.toUpperCase())} />
                                        <button type="button" className="inline-flex items-center justify-center text-xs rounded bg-gray-100 h-12 px-4 text-gray-700 hover:bg-gray-200 transition" onClick={() => setToken(generateToken(6))}>
                                            Neu generieren
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <div className="block text-xs text-slate-700">Onboarding erforderlich?</div>
                                    <div className="flex items-center h-12">
                                        <button
                                            type="button"
                                            onClick={() => setOnboardingRequired((v) => !v)}
                                            className={`inline-flex items-center justify-center text-xs rounded h-12 px-4 transition ${onboardingRequired ? 'bg-orange-600 text-white hover:bg-orange-700' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                                        >
                                            {onboardingRequired ? 'Onboarding Pflicht' : 'Ohne Onboarding'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-1 text-xs">
                                {tokenChecking && <span className="text-slate-600">Prüfe Verfügbarkeit...</span>}
                                {!tokenChecking && token && token.length === 6 && tokenAvailable === true && <span className="text-green-600">Token ist verfügbar</span>}
                                {!tokenChecking && token && token.length !== 6 && <span className="text-red-600">Token muss genau 6 Zeichen haben</span>}
                                {!tokenChecking && token && token.length === 6 && tokenAvailable === false && <span className="text-red-600">Token nicht verfügbar</span>}
                            </div>
                            {createError && <div className="text-xs text-red-600">{createError}</div>}
                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    disabled={createSaving}
                                    onClick={() => {
                                        setCreateModalIn(false);
                                        window.setTimeout(() => {
                                            setCreating(false);
                                            setCreateError(null);
                                            setTitle('');
                                            setSubtitle('');
                                            setDescription('');
                                            setToken('');
                                            setImagePreview(null);
                                            setImageError(null);
                                            setImageGenerating(false);
                                            setDescriptionGenerating(false);
                                            setDescriptionError(null);
                                        }, 200);
                                    }}
                                    className="text-xs rounded bg-gray-100 px-3 py-2 text-gray-700 hover:bg-gray-200 transition"
                                >
                                    Abbrechen
                                </button>
                                <button
                                    disabled={createSaving || imageGenerating || descriptionGenerating || !titleHasContent || !subtitleHasContent || !token || token.length !== 6 || tokenAvailable === false || tokenChecking}
                                    onClick={handleCreateStory}
                                    className="text-xs rounded bg-green-600 px-3 py-2 text-white disabled:opacity-50 hover:bg-green-700 transition"
                                >
                                    {createSaving ? 'Speichere...' : 'Speichern'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {loading ? (
                <p>Loading...</p>
            ) : (
                <ul className="grid grid-cols-2 max-[1000px]:grid-cols-1 gap-2 list-none pb-6 m-0">
                    {stories.map((story: StoryListEntry) => (
                        <li key={story.id} className="border border-gray-300 rounded-lg bg-white hover:shadow-md transition overflow-hidden">
                            <Link href={`/stories/${story.token}`} className="group block no-underline hover:no-underline">
                                <div className="flex flex-row items-stretch gap-3 sm:gap-4">
                                    <div className="relative w-32 sm:w-32 md:w-36 aspect-square overflow-hidden bg-slate-200 flex-shrink-0 flex items-center justify-center">
                                        <img src={`/api/stories/${story.id}/logo-image`} alt={story.title} loading="lazy" onError={handleCardImageError} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                    </div>
                                    <div className="flex-1 min-w-0 flex flex-col gap-2 p-3 sm:p-4">
                                        <div className="text-left">
                                            <h2 className="m-0 text-base sm:text-lg text-blue-950 font-bold break-words">{story.title}</h2>
                                            <p className="m-0 text-sm sm:text-md text-slate-700 break-words">{story.subtitle}</p>
                                        </div>
                                        <span className={`inline-flex w-fit text-xs text-slate-600 px-2 py-1 rounded ${story.onboardingRequired ? 'bg-orange-100 text-orange-700' : 'bg-gray-100'}`}>{story.onboardingRequired ? 'Onboarding Pflicht' : 'Ohne Onboarding'}</span>
                                        <span className="inline-flex border border-gray-400 rounded px-3 py-1 font-mono text-lg text-gray-700 bg-blue-100 w-fit">{story.token}</span>
                                    </div>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
