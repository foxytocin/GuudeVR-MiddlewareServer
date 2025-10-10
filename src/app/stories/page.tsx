'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Story } from '@prisma/client';
import Link from 'next/link';

export default function StoriesPage() {
    const [stories, setStories] = useState<Story[]>([]);
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState('');
    const [subtitle, setSubtitle] = useState('');
    const [token, setToken] = useState('');
    const [creating, setCreating] = useState(false);
    const [createModalIn, setCreateModalIn] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const [createSaving, setCreateSaving] = useState(false);
    const [tokenAvailable, setTokenAvailable] = useState<boolean | null>(null);
    const [tokenChecking, setTokenChecking] = useState(false);
    const [onboardingRequired, setOnboardingRequired] = useState<boolean>(false);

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

    // Refresh list when window regains focus (after editing a story)
    useEffect(() => {
        const onFocus = () => fetchStories();
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [fetchStories]);

    function generateToken(len = 6) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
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
        } else {
            // Reset bei Abbruch
            setToken('');
            setTokenAvailable(null);
            setTokenChecking(false);
            setOnboardingRequired(false);
            setCreateModalIn(false);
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

    async function handleCreateStory() {
        setCreateError(null);
        setCreateSaving(true);
        try {
            const res = await fetch('/api/stories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, subtitle, token: token.toUpperCase().trim(), onboardingRequired }),
            });
            if (res.status === 409) throw new Error('Token bereits vergeben');
            if (!res.ok) throw new Error('Erstellen fehlgeschlagen');
            const created: Story = await res.json();
            setTitle('');
            setSubtitle('');
            setToken('');
            setOnboardingRequired(false);
            // navigate to new story
            window.location.href = `/stories/${created.token}`;
        } catch (e: any) {
            setCreateError(e.message || 'Fehler beim Erstellen');
        } finally {
            setCreateSaving(false);
        }
    }

    return (
        <div className="max-w-6xl mx-auto px-3 sm:px-4">
            <h1>Stories</h1>
            <p>Welcome to the Stories page!</p>
            <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-white">
                <button className="text-sm rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700 transition" onClick={() => setCreating(true)}>
                    Neue Story anlegen
                </button>
            </div>
            {creating && (
                <div
                    className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 transition-opacity duration-200 ${createModalIn ? 'opacity-100 bg-black/40' : 'opacity-0 bg-black/0'}`}
                    onClick={() => {
                        setCreateModalIn(false);
                        window.setTimeout(() => setCreating(false), 200);
                    }}
                >
                    <div className={`relative w-full max-w-2xl rounded-none sm:rounded-lg bg-white p-4 sm:p-6 shadow-2xl transform transition-all duration-200 ease-out max-h-[85vh] overflow-y-auto ${createModalIn ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`} onClick={(e) => e.stopPropagation()}>
                        <div className="text-sm font-semibold mb-3">Neue Story</div>
                        <div className="space-y-2">
                            <input type="text" className="w-full rounded border border-gray-300 text-sm h-12 px-3" placeholder="Titel der Story" value={title} onChange={(e) => setTitle(e.target.value)} />
                            <input type="text" className="w-full rounded border border-gray-300 text-sm h-12 px-3" placeholder="Untertitel der Story" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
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
                                            setToken('');
                                        }, 200);
                                    }}
                                    className="text-xs rounded bg-gray-100 px-3 py-2 text-gray-700 hover:bg-gray-200 transition"
                                >
                                    Abbrechen
                                </button>
                                <button
                                    disabled={createSaving || !title || !subtitle || !token || token.length !== 6 || tokenAvailable === false || tokenChecking}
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
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 list-none p-0 m-0">
                    {stories.map((story: Story) => (
                        <li
                            key={story.id}
                            className="relative border-[1px] border-gray-400 rounded-lg overflow-hidden hover:shadow-md transition brightness-110 hover:brightness-100"
                            style={{ backgroundImage: `url(/api/stories/${story.id}/image)`, backgroundSize: 'cover', backgroundPosition: 'center' }}
                        >
                            <Link href={`/stories/${story.token}`} className="block no-underline hover:no-underline" style={{ textDecoration: 'none' }}>
                                <div className="absolute inset-0 w-full h-full bg-white/85 backdrop-blur supports-[backdrop-filter]:bg-white/70 z-0" />
                                <div className="relative px-3 sm:px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 z-10">
                                    <div className="text-left w-full sm:w-auto">
                                        <h2 className="m-0 text-base sm:text-lg text-blue-950 font-bold break-words">{story.title}</h2>
                                        <p className="m-0 text-sm sm:text-md text-slate-700 break-words">{story.subtitle}</p>
                                        <span className={`text-xs text-center text-slate-600 ${story.onboardingRequired ? 'bg-orange-100 text-orange-700' : 'bg-gray-100'}`}>{story.onboardingRequired ? 'Onboarding Pflicht' : 'Ohne Onboarding'}</span>
                                    </div>
                                    <span className="border-[1px] border-gray-400 rounded px-3 sm:px-4 py-2 whitespace-nowrap font-mono text-xl sm:text-2xl text-gray-700 bg-blue-100 text-center w-full sm:w-auto">
                                        {story.token}
                                    </span>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
