'use client';

import { use, useEffect, useState, useCallback, useRef } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import type { DragEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Story, StoryBranchPath, StoryItem } from '@prisma/client';
import Link from 'next/link';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';

type StoryItemWithBranches = StoryItem & { branchChildren?: StoryItemWithBranches[] };
type StoryWithItems = Story & { storyItems: StoryItemWithBranches[]; ruleSet?: { id: number; name: string } | null };
type BranchPath = 'A' | 'B';

function autoResize(el: HTMLTextAreaElement | null) {
    if (!el) return;
    const prevScroll = window.scrollY;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
    if (window.scrollY !== prevScroll) {
        window.scrollTo({ top: prevScroll });
    }
}

type PageProps = {
    params: Promise<{ storieToken: string }>;
};

export default function StoryPage({ params }: PageProps) {
    const router = useRouter();
    const { storieToken } = use(params);
    const [story, setStory] = useState<StoryWithItems | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Zentraler Edit-Status (welches Item wird editiert)
    const [editingItemId, setEditingItemId] = useState<number | null>(null);
    const [editOnboardingRequired, setEditOnboardingRequired] = useState<boolean>(false);

    // States für neues Item
    const emptyItemForm = {
        instructionText: '',
        talkToAssistantExpectedResult: '',
        successText: '',
        helpText: '',
        errorText: '',
        allowSmalltalk: false,
        isBranchingPoint: false,
        decisionExpectedResultA: '',
        decisionExpectedResultB: '',
    };
    const [creating, setCreating] = useState(false);
    const [newItemForm, setNewItemForm] = useState(emptyItemForm);
    const [createSaving, setCreateSaving] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const [kiLoading, setKiLoading] = useState(false);
    const [kiError, setKiError] = useState<string | null>(null);
    const [imageReadyTs, setImageReadyTs] = useState<number | null>(null);
    const [envReadyTs, setEnvReadyTs] = useState<number | null>(null);
    const [hasEnvironment, setHasEnvironment] = useState<boolean>(false);
    const [bulkGenerateCount, setBulkGenerateCount] = useState(10);
    const [bulkGenerateLevel, setBulkGenerateLevel] = useState<string>('A2');
    const [bulkGenerating, setBulkGenerating] = useState(false);
    const [bulkGenerateError, setBulkGenerateError] = useState<string | null>(null);
    const [draggingId, setDraggingId] = useState<number | null>(null);
    const [dragOverId, setDragOverId] = useState<number | null>(null);
    const [dragOverEnd, setDragOverEnd] = useState(false);
    const [reorderSaving, setReorderSaving] = useState(false);
    const [reorderError, setReorderError] = useState<string | null>(null);
    const [languageData, setLanguageData] = useState<Record<number, { level: string; reason?: string }>>({});
    const [detectingLevel, setDetectingLevel] = useState<Record<number, boolean>>({});
    const [sessionUser, setSessionUser] = useState<{ id: number; admin: boolean; teacher: boolean } | null>(null);

    const canEdit = !!(sessionUser && (sessionUser.admin || (story?.userId && sessionUser.teacher && story.userId === sessionUser.id)));
    const canManageRuleSet = !!(sessionUser && (sessionUser.admin || (story?.userId && sessionUser.teacher && story.userId === sessionUser.id)));

    const reloadStory = useCallback(
        async (opts?: { silent?: boolean }) => {
            const silent = Boolean(opts?.silent);
            if (!silent) setLoading(true);
            setError(null);
            try {
                const res = await fetch(`/api/get-story-by-token/${storieToken}`, { cache: 'no-store' });
                if (res.status === 404) {
                    setStory(null);
                    return;
                }
                if (!res.ok) throw new Error('Failed to load story');
                const data: StoryWithItems = await res.json();
                const sortedItems = sortStoryItems(data.storyItems || []);
                setStory({ ...data, storyItems: sortedItems });
                setEditOnboardingRequired(Boolean(data.onboardingRequired));

                // Populate languageData from items
                const initialLangData: Record<number, { level: string; reason?: string }> = {};
                const traverse = (items: StoryItemWithBranches[]) => {
                    for (const it of items) {
                        if ((it as any).languageLevel) {
                            initialLangData[it.id] = {
                                level: (it as any).languageLevel,
                                reason: (it as any).languageLevelReason || undefined,
                            };
                        }
                        if (it.branchChildren?.length) {
                            traverse(it.branchChildren);
                        }
                    }
                };
                traverse(sortedItems);
                setLanguageData(initialLangData);
            } catch (e: any) {
                setError(e.message || 'Error');
            } finally {
                if (!silent) setLoading(false);
            }
        },
        [storieToken],
    );

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch('/api/auth/me', { cache: 'no-store' });
                const data = await res.json();
                if (cancelled) return;
                if (data?.authenticated && data.user) {
                    setSessionUser({ id: Number(data.user.id), admin: !!data.user.admin, teacher: !!data.user.teacher });
                } else {
                    setSessionUser(null);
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

    // Falls ein Edit beginnt, Erstellvorgang abbrechen
    useEffect(() => {
        if (editingItemId) {
            setCreating(false);
            setNewItemForm(emptyItemForm);
            setCreateError(null);
        }
    }, [editingItemId]);

    useEffect(() => {
        if (!canEdit) {
            setCreating(false);
            setEditingItemId(null);
        }
    }, [canEdit]);

    useEffect(() => {
        void reloadStory();
        // placeholder; actual env check happens once story is loaded
        return () => {
            /* no-op cleanup */
        };
    }, [reloadStory]);

    // After story is available, check if an environment image exists
    useEffect(() => {
        (async () => {
            try {
                if (!story) return;
                const res = await fetch(`/api/stories/${story.id}/environment-image`, { method: 'HEAD', cache: 'no-store' });
                setHasEnvironment(res.ok);
            } catch {
                setHasEnvironment(false);
            }
        })();
    }, [story]);

    async function handleCreateNewItem() {
        if (!story) return;
        if (!canEdit) return;
        const branchingActive = !!newItemForm.isBranchingPoint;
        if (branchingActive && (newItemForm.decisionExpectedResultA.trim() === '' || newItemForm.decisionExpectedResultB.trim() === '')) {
            setCreateError('Beide Expected Results (Pfad A/B) sind erforderlich, wenn verzweigt wird.');
            return;
        }
        setCreateError(null);
        setCreateSaving(true);
        try {
            const nextOrder = story.storyItems.length > 0 ? Math.max(...story.storyItems.map((si) => si.orderNumber ?? 0)) + 1 : 1;

            const res = await fetch('/api/story-items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    storyId: story.id,
                    orderNumber: nextOrder,
                    ...newItemForm,
                    allowSmalltalk: newItemForm.allowSmalltalk,
                    decisionExpectedResultA: newItemForm.decisionExpectedResultA,
                    decisionExpectedResultB: newItemForm.decisionExpectedResultB,
                }),
            });
            if (!res.ok) throw new Error('Erstellen fehlgeschlagen');
            const created: StoryItemWithBranches = { ...(await res.json()), branchChildren: [] };

            setStory((prev) => (prev ? { ...prev, storyItems: sortStoryItems([...prev.storyItems, created]) } : prev));
            setNewItemForm(emptyItemForm);
            setCreating(false);
        } catch (e: any) {
            setCreateError(e.message || 'Fehler');
        } finally {
            setCreateSaving(false);
        }
    }

    async function handleGenerateByAI() {
        if (!story || kiLoading || !canEdit) return;
        setKiError(null);
        setKiLoading(true);
        try {
            const payload = {
                story: {
                    title: story.title,
                    subtitle: story.subtitle,
                    description: (story as any).description,
                    onboardingRequired: story.onboardingRequired,
                    items: (story.storyItems || []).map((it) => ({
                        orderNumber: it.orderNumber,
                        instructionText: it.instructionText,
                        successText: it.successText,
                        errorText: it.errorText,
                        helpText: it.helpText,
                        talkToAssistantExpectedResult: it.talkToAssistantExpectedResult,
                    })),
                },
            };

            const res = await fetch('/api/story-items/suggest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err?.error || 'KI-Vorschlag fehlgeschlagen');
            }
            const data = await res.json();
            const sug = data?.suggestion;
            if (!sug) throw new Error('Kein Vorschlag erhalten');

            setNewItemForm({
                instructionText: String(sug.instructionText || ''),
                talkToAssistantExpectedResult: String(sug.talkToAssistantExpectedResult || ''),
                successText: String(sug.successText || ''),
                helpText: String(sug.helpText || ''),
                errorText: String(sug.errorText || ''),
                allowSmalltalk: false,
                isBranchingPoint: false,
                decisionExpectedResultA: '',
                decisionExpectedResultB: '',
            });
        } catch (e: any) {
            setKiError(e.message || 'Fehler bei der KI-Erstellung');
        } finally {
            setKiLoading(false);
        }
    }

    async function handleGenerateStoryImage(button?: HTMLButtonElement | null) {
        if (!story) return;
        if (!canEdit) return;
        const description = String((story as any).description || '').trim();
        if (!description) {
            alert('Bitte ergänze zuerst eine Beschreibung.');
            return;
        }
        if (button) {
            button.disabled = true;
            button.innerText = 'Erzeuge Logo...';
        }
        try {
            const res = await fetch(`/api/stories/${story.id}/generate-image?size=1024x1024&quality=standard&style=vivid`, { method: 'POST' });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}) as any);
                throw new Error(err?.error || 'Generierung fehlgeschlagen');
            }
            setImageReadyTs(Date.now());
            setStory((prev) => (prev ? ({ ...(prev as any), logoImageId: (prev as any).logoImageId ?? 1 } as any) : prev));
            router.refresh();
        } catch (e: any) {
            alert(e.message || 'Fehler bei der Bildgenerierung');
        } finally {
            if (button) {
                button.disabled = false;
                button.innerText = 'Logo mit KI erstellen';
            }
        }
    }

    async function handleGenerateEnvironment(button?: HTMLButtonElement | null) {
        if (!story) return;
        if (!canEdit) return;
        const description = String((story as any).description || '').trim();
        if (!description) {
            alert('Bitte ergänze zuerst eine Beschreibung.');
            return;
        }
        if (button) {
            button.disabled = true;
            button.innerText = 'Erzeuge Umgebung...';
        }
        try {
            const res = await fetch(`/api/stories/${story.id}/generate-environment`, { method: 'POST' });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}) as any);
                throw new Error(err?.error || 'Generierung fehlgeschlagen');
            }
            setEnvReadyTs(Date.now());
            setHasEnvironment(true);
            router.refresh();
        } catch (e: any) {
            alert(e.message || 'Fehler bei der Umgebungs-Generierung');
        } finally {
            if (button) {
                button.disabled = false;
                button.innerText = 'Umgebungsbild erstellen';
            }
        }
    }

    async function handleGenerateInitialItems() {
        if (!story || bulkGenerating || !canEdit) return;
        setBulkGenerateError(null);
        const description = String((story as any).description || '').trim();
        if (!description) {
            setBulkGenerateError('Bitte ergänze zuerst eine Story-Beschreibung.');
            return;
        }
        setBulkGenerating(true);
        try {
            const res = await fetch(`/api/stories/${story.id}/generate-items`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ count: bulkGenerateCount, level: bulkGenerateLevel }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Generierung fehlgeschlagen');
            const created: StoryItemWithBranches[] = Array.isArray(data?.items) ? data.items : [];
            if (!created.length) throw new Error('Keine Items erzeugt');
            await reloadStory({ silent: false });
            setCreating(false);
            setNewItemForm(emptyItemForm);
        } catch (e: any) {
            setBulkGenerateError(e?.message || 'Fehler bei der Generierung');
        } finally {
            setBulkGenerating(false);
        }
    }

    async function handleDetectLanguageLevel(itemId: number) {
        if (!canEdit) return;
        setDetectingLevel((prev) => ({ ...prev, [itemId]: true }));
        try {
            const res = await fetch(`/api/story-items/${itemId}/detect-language-level`, {
                method: 'POST',
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err?.error || 'Detection failed');
            }
            const data = await res.json();
            setLanguageData((prev) => ({ ...prev, [itemId]: { level: data.level, reason: data.reason } }));
        } catch (e: any) {
            alert(e.message || 'Fehler bei der Sprachniveau-Erkennung');
        } finally {
            setDetectingLevel((prev) => ({ ...prev, [itemId]: false }));
        }
    }

    function getLevelColorClass(level: string): string {
        switch (level) {
            case 'A1':
                return 'bg-green-100 text-green-700 hover:bg-green-200';
            case 'A2':
                return 'bg-green-200 text-green-800 hover:bg-green-300';
            case 'B1':
                return 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200';
            case 'B2':
                return 'bg-yellow-200 text-yellow-800 hover:bg-yellow-300';
            case 'C1':
                return 'bg-orange-100 text-orange-700 hover:bg-orange-200';
            case 'C2':
                return 'bg-red-100 text-red-700 hover:bg-red-200';
            default:
                return 'bg-gray-100 text-gray-600 hover:bg-gray-200';
        }
    }

    const dragInteractionDisabled = () => !canEdit || !story || story.storyItems.length < 2 || editingItemId !== null || creating || reorderSaving;

    const updateStoryItems = (items: StoryItemWithBranches[]) => {
        setStory((prev) => (prev ? { ...prev, storyItems: items } : prev));
    };

    const resetDragState = () => {
        setDraggingId(null);
        setDragOverId(null);
        setDragOverEnd(false);
    };

    async function persistOrderChange(storyId: number, nextItems: StoryItemWithBranches[], previousItems: StoryItemWithBranches[]) {
        setReorderSaving(true);
        try {
            const res = await fetch('/api/story-items/reorder', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    storyId,
                    orderedIds: nextItems.map((it) => it.id),
                }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err?.error || 'Sortierung konnte nicht gespeichert werden');
            }
            setReorderError(null);
        } catch (e: any) {
            setReorderError(e?.message || 'Sortierung konnte nicht gespeichert werden');
            setStory((prev) => {
                if (!prev || prev.id !== storyId) return prev;
                return { ...prev, storyItems: previousItems };
            });
        } finally {
            setReorderSaving(false);
        }
    }

    const handleItemUpdated = useCallback((updated: StoryItemWithBranches) => {
        setStory((prev) => (prev ? { ...prev, storyItems: replaceItemInTree(prev.storyItems, updated) } : prev));
    }, []);

    const handleItemDeleted = useCallback((id: number) => {
        setStory((prev) => (prev ? { ...prev, storyItems: removeItemFromTree(prev.storyItems, id) } : prev));
    }, []);

    const handleCreateBranchItem = useCallback(
        async (parentId: number, path: BranchPath, payload: { instructionText: string; talkToAssistantExpectedResult: string; successText?: string; helpText?: string; errorText?: string }) => {
            if (!story) throw new Error('Keine Story geladen');
            if (!canEdit) throw new Error('Keine Berechtigung');
            const parent = story.storyItems ? findItemInTree(story.storyItems, parentId) : null;
            if (!parent) throw new Error('Parent-Item nicht gefunden');
            const siblings = (parent.branchChildren || []).filter((c) => c.branchPath === (path === 'A' ? StoryBranchPath.A : StoryBranchPath.B));
            const nextOrder = siblings.length > 0 ? Math.max(...siblings.map((s) => s.orderNumber ?? 0)) + 1 : 1;
            const res = await fetch('/api/story-items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    storyId: story.id,
                    orderNumber: nextOrder,
                    branchParentId: parentId,
                    branchPath: path,
                    instructionText: payload.instructionText,
                    talkToAssistantExpectedResult: payload.talkToAssistantExpectedResult,
                    successText: payload.successText ?? '',
                    helpText: payload.helpText ?? '',
                    errorText: payload.errorText ?? '',
                }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err?.error || 'Erstellen fehlgeschlagen');
            }
            const created: StoryItemWithBranches = { ...(await res.json()), branchChildren: [] };
            setStory((prev) => (prev ? { ...prev, storyItems: addChildToTree(prev.storyItems, parentId, created) } : prev));
        },
        [story],
    );

    const handleDragStart = (event: DragEvent<HTMLLIElement>, itemId: number) => {
        if (dragInteractionDisabled()) return;
        if (event.dataTransfer) {
            event.dataTransfer.setData('text/plain', String(itemId));
            event.dataTransfer.effectAllowed = 'move';
            try {
                event.dataTransfer.setDragImage(event.currentTarget, 0, 0);
            } catch {
                // ignore drag image errors (e.g., unsupported browsers)
            }
        }
        setDraggingId(itemId);
        setDragOverId(null);
        setDragOverEnd(false);
        setReorderError(null);
    };

    const handleDragEnter = (itemId: number) => {
        if (dragInteractionDisabled() || draggingId === null || draggingId === itemId) return;
        setDragOverId(itemId);
        setDragOverEnd(false);
    };

    const handleDragOver = (event: DragEvent<HTMLLIElement>) => {
        if (draggingId !== null) {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
        }
    };

    const handleDrop = (event: DragEvent<HTMLLIElement>, targetId: number) => {
        event.preventDefault();
        event.stopPropagation();
        if (!story || dragInteractionDisabled() || draggingId === null || draggingId === targetId) {
            resetDragState();
            return;
        }
        const previousSnapshot = cloneStoryItems(story.storyItems);
        const nextOrder = moveItemBeforeTarget(story.storyItems, draggingId, targetId);
        if (!nextOrder) {
            resetDragState();
            return;
        }
        const normalized = normalizeOrderNumbers(nextOrder);
        updateStoryItems(normalized);
        const currentStoryId = story.id;
        resetDragState();
        void persistOrderChange(currentStoryId, normalized, previousSnapshot);
    };

    const handleDropToEnd = (event: DragEvent<HTMLLIElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (!story || dragInteractionDisabled() || draggingId === null) {
            resetDragState();
            return;
        }
        if (story.storyItems[story.storyItems.length - 1]?.id === draggingId) {
            resetDragState();
            return;
        }
        const previousSnapshot = cloneStoryItems(story.storyItems);
        const nextOrder = moveItemToEnd(story.storyItems, draggingId);
        if (!nextOrder) {
            resetDragState();
            return;
        }
        const normalized = normalizeOrderNumbers(nextOrder);
        updateStoryItems(normalized);
        const currentStoryId = story.id;
        resetDragState();
        void persistOrderChange(currentStoryId, normalized, previousSnapshot);
    };

    const handleDragEnd = () => {
        resetDragState();
    };

    if (loading) {
        return (
            <main className="mx-auto max-w-4xl p-6">
                <p className="text-sm text-slate-700">Loading story...</p>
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
                <p className="text-sm text-slate-700">Story not found.</p>
            </main>
        );
    }

    const descriptionAvailable = Boolean(String((story as any).description || '').trim());
    const descriptionText = descriptionAvailable ? String((story as any).description || '').trim() : '';
    const hasImage = Boolean((story as any)?.logoImageId || imageReadyTs);
    const noItems = !story.storyItems || story.storyItems.length === 0;
    const dragDisabled = dragInteractionDisabled();
    const dragHint = reorderSaving ? 'Sortierung wird gespeichert...' : dragDisabled ? 'Sortieren während Bearbeitung deaktiviert' : 'Per Drag & Drop sortieren';
    const createRequiredMissing = newItemForm.instructionText.trim() === '' || newItemForm.talkToAssistantExpectedResult.trim() === '' || (newItemForm.isBranchingPoint && (newItemForm.decisionExpectedResultA.trim() === '' || newItemForm.decisionExpectedResultB.trim() === ''));

    return (
        <main className="relative mx-auto max-w-6xl px-2 sm:px-6 py-3 sm:py-6 text-slate-800">
            {/* Overlay bei aktivem Edit: blockiert Interaktion mit der Seite */}
            {editingItemId && <div className="fixed inset-0 sm:top-[60px] z-40 bg-black/40 transition-opacity" />}

            <div className="space-y-8">
                <div className="group z-30 py-3 sm:py-4 bg-white backdrop-blur supports-[backdrop-filter]:bg-white/75">
                    {/* Display mode */}
                    {editingItemId !== -1 && (
                        <>
                            <div className="flex items-center justify-between mb-2">
                                <div className="text-sm text-slate-600">
                                    Aktuelles Rule-Set: <span className="font-medium">{(story as any)?.ruleSet?.name ?? DEFAULT_RULESET_NAME}</span>
                                </div>
                                {canManageRuleSet && (story as any)?.ruleSet?.id ? (
                                    <Link href={`/admin/rule-sets/${(story as any)?.ruleSet?.id}?returnTo=/stories/${storieToken}`} className="text-xs rounded bg-blue-600 text-white px-3 py-2 hover:bg-blue-700" prefetch={false}>
                                        Rule-Set bearbeiten
                                    </Link>
                                ) : (
                                    <span className="text-[11px] text-slate-500">Rule-Set schreibgeschützt</span>
                                )}
                            </div>
                            <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
                                {(hasImage || hasEnvironment) && (
                                    <div className="order-1 flex flex-col gap-3 justify-center md:justify-start">
                                        {hasImage && (
                                            <div className="relative w-full max-w-full md:max-w-md aspect-square overflow-hidden rounded border border-slate-200 shadow-sm">
                                                <img src={`/api/stories/${story.id}/logo-image${imageReadyTs ? `?t=${imageReadyTs}` : ''}`} alt="Story Bild" className="absolute inset-0 h-full w-full object-cover" />
                                            </div>
                                        )}
                                        {hasEnvironment && (
                                            <div className="relative w-full max-w-full md:max-w-2xl aspect-[2/1] overflow-hidden rounded border border-slate-200 shadow-sm">
                                                <img src={`/api/stories/${story.id}/environment-image?fmt=jpeg&max=2048&q=85${envReadyTs ? `&t=${envReadyTs}` : ''}`} alt="Umgebungsbild (Panorama)" className="absolute inset-0 h-full w-full object-cover" />
                                            </div>
                                        )}
                                    </div>
                                )}
                                <div className="order-2 flex flex-col gap-3">
                                    <div>
                                        <h1 className="text-3xl font-semibold">{story.title}</h1>
                                        {story.subtitle && <p className="text-slate-700">{story.subtitle}</p>}
                                    </div>
                                    {descriptionAvailable ? (
                                        <p className="text-slate-700 whitespace-pre-line">{descriptionText}</p>
                                    ) : (
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                                            <p className="flex-1 text-xs text-slate-600">Keine Beschreibung vorhanden. Du kannst eine KI-Beschreibung auf Basis von Titel, Untertitel und ggf. vorhandenen Items vorschlagen lassen – danach steht dir auch die Bildgenerierung mit KI zur Verfügung.</p>
                                            <button
                                                type="button"
                                                id="suggest-description-btn"
                                                onClick={async () => {
                                                    if (!canEdit) return;
                                                    try {
                                                        const btn = document.getElementById('suggest-description-btn') as HTMLButtonElement | null;
                                                        if (btn) {
                                                            btn.disabled = true;
                                                            btn.innerText = 'Vorschlag wird erstellt...';
                                                        }
                                                        const res = await fetch(`/api/stories/${story.id}/suggest-description`, { method: 'POST' });
                                                        const data = await res.json();
                                                        if (!res.ok) throw new Error(data?.error || 'Vorschlag fehlgeschlagen');
                                                        const suggestion = String(data?.suggestion || '').trim();
                                                        if (!suggestion) throw new Error('Leerer Vorschlag');
                                                        const put = await fetch(`/api/stories/${story.id}`, {
                                                            method: 'PUT',
                                                            headers: { 'Content-Type': 'application/json' },
                                                            body: JSON.stringify({ description: suggestion }),
                                                        });
                                                        const updated = await put.json();
                                                        if (!put.ok) throw new Error(updated?.error || 'Speichern fehlgeschlagen');
                                                        setStory((prev) => (prev ? ({ ...prev, description: suggestion } as any) : prev));
                                                    } catch (e: any) {
                                                        alert(e.message || 'Fehler beim Erstellen der Beschreibung');
                                                    } finally {
                                                        const btn = document.getElementById('suggest-description-btn') as HTMLButtonElement | null;
                                                        if (btn) {
                                                            btn.disabled = false;
                                                            btn.innerText = 'Beschreibung mit KI erstellen';
                                                        }
                                                    }
                                                }}
                                                disabled={!canEdit}
                                                className={`w-full sm:w-auto text-xs rounded px-3 py-2 h-fit sm:mt-0 transition ${canEdit ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-500 cursor-not-allowed'}`}
                                            >
                                                Beschreibung mit KI erstellen
                                            </button>
                                        </div>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`text-xs text-center text-slate-600 ${story.onboardingRequired ? 'bg-orange-100 text-orange-700' : 'bg-gray-100'} px-2 py-1 rounded`}>{story.onboardingRequired ? 'Onboarding Pflicht' : 'Ohne Onboarding'}</span>
                                        <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                                            {story.createdAt && <span>Created: {new Date(story.createdAt).toLocaleString()}</span>}
                                            {story.updatedAt && <span>Updated: {new Date(story.updatedAt).toLocaleString()}</span>}
                                        </div>
                                    </div>
                                    {!canEdit && <div className="text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded px-3 py-2 w-full">Schreibgeschützt: Fremde Stories können nur angesehen werden.</div>}
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={(e) => handleGenerateStoryImage(e.currentTarget as HTMLButtonElement)}
                                            disabled={!descriptionAvailable || !canEdit}
                                            className={`text-xs rounded px-3 py-1 transition ${descriptionAvailable && canEdit ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                                        >
                                            {hasImage ? 'Neues Logo mit KI erstellen' : 'Logo mit KI erstellen'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => handleGenerateEnvironment(e.currentTarget as HTMLButtonElement)}
                                            disabled={!descriptionAvailable || !canEdit}
                                            className={`text-xs rounded px-3 py-1 transition ${descriptionAvailable && canEdit ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                                        >
                                            Umgebungsbild erstellen
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (document.getElementById('edit-modal-story')) return;
                                                const overlay = document.createElement('div');
                                                overlay.id = 'edit-modal-story';
                                                overlay.className = 'fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4 sm:p-6 opacity-0 transition-opacity duration-200';

                                                const titleVal = String(story.title || '');
                                                const subtitleVal = String(story.subtitle || '');
                                                const onboarding = !!story.onboardingRequired;

                                                overlay.innerHTML = `
                                        <div class="w-full max-w-2xl rounded-none sm:rounded-lg bg-white shadow-lg border border-gray-200 transform opacity-0 scale-95 transition-all duration-200 ease-out max-h-[85vh] overflow-y-auto">
                                            <div class="px-4 sm:px-5 pt-4 pb-3 border-b border-gray-100">
                                                <h2 class="text-sm font-semibold text-gray-800">Story bearbeiten</h2>
                                            </div>
                                            <div class="px-4 sm:px-5 py-4 text-sm text-gray-700 space-y-4">
                                                <div>
                                                    <div class="text-[11px] font-semibold uppercase tracking-wide text-gray-600 mb-1">Titel</div>
                                                    <textarea id="edit-story-title" class="w-full rounded border border-gray-300 p-2 text-sm resize-y min-h-[60px] focus:outline-none focus:ring-2 focus:ring-blue-200">${titleVal.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea>
                                                </div>
                                                <div>
                                                    <div class="text-[11px] font-semibold uppercase tracking-wide text-gray-600 mb-1">Untertitel</div>
                                                    <textarea id="edit-story-subtitle" class="w-full rounded border border-gray-300 p-2 text-sm resize-y min-h-[60px] focus:outline-none focus:ring-2 focus:ring-blue-200">${subtitleVal.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea>
                                                </div>
                                                <div>
                                                    <div class="text-[11px] font-semibold uppercase tracking-wide text-gray-600 mb-1">Beschreibung</div>
                                                    <textarea id="edit-story-description" class="w-full rounded border border-gray-300 p-2 text-sm resize-y min-h-[150px] focus:outline-none focus:ring-2 focus:ring-blue-200">${String((story as any).description || '')
                                                        .replace(/&/g, '&amp;')
                                                        .replace(/</g, '&lt;')}</textarea>
                                                </div>
                                                <div class="flex items-center gap-2">
                                                    <button id="edit-onboarding-toggle" class="text-xs rounded px-3 py-1 ${onboarding ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-700'} transition">
                                                        ${onboarding ? 'Onboarding Pflicht' : 'Ohne Onboarding'}
                                                    </button>
                                                    <span class="text-xs text-slate-700">Onboarding-Einstellung umschalten</span>
                                                </div>
                                            </div>
                                            <div class="px-4 sm:px-5 py-4 flex items-center justify-end gap-2 border-t border-gray-100">
                                                <button data-cancel class="text-xs rounded bg-gray-100 px-3 h-8 text-gray-600 hover:bg-gray-200 transition">Abbrechen</button>
                                                <button data-confirm class="text-xs rounded bg-green-600 px-3 h-8 text-white hover:bg-green-700 transition">Speichern</button>
                                            </div>
                                        </div>
                                    `;

                                                const modal = overlay.firstElementChild as HTMLDivElement;
                                                let onboardingActive = onboarding;

                                                function animateIn() {
                                                    requestAnimationFrame(() => {
                                                        overlay.classList.remove('opacity-0');
                                                        overlay.classList.add('opacity-100');
                                                        modal.classList.remove('opacity-0', 'scale-95');
                                                        modal.classList.add('opacity-100', 'scale-100');
                                                    });
                                                }

                                                function animateOut(onDone: () => void) {
                                                    overlay.classList.add('opacity-0');
                                                    modal.classList.add('opacity-0', 'scale-95');
                                                    let finished = false;
                                                    const cleanup = () => {
                                                        if (finished) return;
                                                        finished = true;
                                                        onDone();
                                                    };
                                                    const handler = (e: TransitionEvent) => {
                                                        if (e.target === modal) cleanup();
                                                    };
                                                    modal.addEventListener('transitionend', handler, { once: true });
                                                    window.setTimeout(cleanup, 350);
                                                }

                                                const toggleBtn = overlay.querySelector('#edit-onboarding-toggle') as HTMLButtonElement | null;
                                                if (toggleBtn) {
                                                    toggleBtn.addEventListener('click', () => {
                                                        onboardingActive = !onboardingActive;
                                                        toggleBtn.className = `text-xs rounded px-3 py-1 transition ${onboardingActive ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-700'}`;
                                                        toggleBtn.textContent = onboardingActive ? 'Onboarding Pflicht' : 'Ohne Onboarding';
                                                    });
                                                }

                                                const cancel = () => animateOut(() => overlay.remove());

                                                const confirm = async () => {
                                                    const confirmBtn = overlay.querySelector('[data-confirm]') as HTMLButtonElement | null;
                                                    if (confirmBtn) {
                                                        confirmBtn.disabled = true;
                                                        confirmBtn.textContent = 'Speichere...';
                                                    }
                                                    try {
                                                        const titleEl = overlay.querySelector('#edit-story-title') as HTMLTextAreaElement | null;
                                                        const subtitleEl = overlay.querySelector('#edit-story-subtitle') as HTMLTextAreaElement | null;
                                                        const descEl = overlay.querySelector('#edit-story-description') as HTMLTextAreaElement | null;
                                                        const payload: any = {
                                                            onboardingRequired: !!onboardingActive,
                                                        };
                                                        if (titleEl) payload.title = titleEl.value;
                                                        if (subtitleEl) payload.subtitle = subtitleEl.value;
                                                        if (descEl) payload.description = descEl.value;
                                                        const res = await fetch(`/api/stories/${story.id}`, {
                                                            method: 'PUT',
                                                            headers: { 'Content-Type': 'application/json' },
                                                            body: JSON.stringify(payload),
                                                        });
                                                        if (!res.ok) throw new Error('Speichern fehlgeschlagen');
                                                        const updated = await res.json();
                                                        setStory((prev) => (prev ? { ...prev, ...updated } : prev));
                                                        animateOut(() => overlay.remove());
                                                    } catch (e: any) {
                                                        alert(e.message || 'Fehler beim Speichern');
                                                        if (confirmBtn) {
                                                            confirmBtn.disabled = false;
                                                            confirmBtn.textContent = 'Speichern';
                                                        }
                                                    }
                                                };

                                                overlay.addEventListener('click', (e) => {
                                                    if (e.target === overlay) cancel();
                                                });
                                                overlay.querySelector('[data-cancel]')?.addEventListener('click', cancel);
                                                overlay.querySelector('[data-confirm]')?.addEventListener('click', confirm);

                                                document.body.appendChild(overlay);
                                                animateIn();
                                            }}
                                            disabled={!canEdit || creating || (editingItemId !== null && editingItemId !== -1)}
                                            className={`text-xs rounded px-2 py-1 transition ${!canEdit || creating || (editingItemId !== null && editingItemId !== -1) ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-blue-100 text-blue-600 hover:bg-blue-200'}`}
                                        >
                                            Bearbeiten
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (document.getElementById('delete-modal-story')) return;
                                                const overlay = document.createElement('div');
                                                overlay.id = 'delete-modal-story';
                                                overlay.className = 'fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4 sm:p-6 opacity-0 transition-opacity duration-200';

                                                overlay.innerHTML = `
                                        <div class="w-full max-w-sm rounded-none sm:rounded-lg bg-white shadow-lg border border-gray-200 transform opacity-0 scale-95 transition-all duration-200 ease-out max-h-[85vh] overflow-y-auto">
                                            <div class="px-4 sm:px-5 pt-4 pb-3 border-b border-gray-100">
                                                <h2 class="text-sm font-semibold text-gray-800">Story löschen</h2>
                                            </div>
                                            <div class="px-4 sm:px-5 py-4 text-sm text-gray-600 space-y-3">
                                                <p>Soll diese Story wirklich gelöscht werden? Dieser Vorgang ist permanent.</p>
                                                <div class="rounded bg-gray-50 px-3 py-2 text-xs text-slate-700">
                                                    ID: ${story.id}<br/>
                                                    Title: ${String(story.title).slice(0, 60)}
                                                </div>
                                            </div>
                                            <div class="px-4 sm:px-5 py-4 flex items-center justify-end gap-2 border-t border-gray-100">
                                                <button data-cancel class="text-xs rounded bg-gray-100 px-3 h-8 text-gray-600 hover:bg-gray-200 transition">Abbrechen</button>
                                                <button data-confirm class="text-xs rounded bg-red-600 px-3 h-8 text-white hover:bg-red-700 transition">Löschen</button>
                                            </div>
                                        </div>
                                    `;

                                                const modal = overlay.firstElementChild as HTMLDivElement;

                                                function animateIn() {
                                                    requestAnimationFrame(() => {
                                                        overlay.classList.remove('opacity-0');
                                                        overlay.classList.add('opacity-100');
                                                        modal.classList.remove('opacity-0', 'scale-95');
                                                        modal.classList.add('opacity-100', 'scale-100');
                                                    });
                                                }

                                                function animateOut(onDone: () => void) {
                                                    overlay.classList.add('opacity-0');
                                                    modal.classList.add('opacity-0', 'scale-95');
                                                    let finished = false;
                                                    const cleanup = () => {
                                                        if (finished) return;
                                                        finished = true;
                                                        onDone();
                                                    };
                                                    const handler = (e: TransitionEvent) => {
                                                        if (e.target === modal) cleanup();
                                                    };
                                                    modal.addEventListener('transitionend', handler, { once: true });
                                                    window.setTimeout(cleanup, 350);
                                                }

                                                const cancel = () => {
                                                    animateOut(() => overlay.remove());
                                                };

                                                const confirm = async () => {
                                                    const confirmBtn = overlay.querySelector('[data-confirm]') as HTMLButtonElement | null;
                                                    if (confirmBtn) {
                                                        confirmBtn.disabled = true;
                                                        confirmBtn.innerText = 'Lösche...';
                                                    }
                                                    try {
                                                        const res = await fetch(`/api/stories/${story.id}`, { method: 'DELETE' });
                                                        if (!res.ok) throw new Error('Löschen fehlgeschlagen');
                                                        // navigate away after deletion
                                                        router.push('/stories');
                                                    } catch (e: any) {
                                                        alert(e.message || 'Fehler beim Löschen');
                                                        if (confirmBtn) {
                                                            confirmBtn.disabled = false;
                                                            confirmBtn.innerText = 'Löschen';
                                                        }
                                                    } finally {
                                                        animateOut(() => overlay.remove());
                                                    }
                                                };

                                                overlay.addEventListener('click', (e) => {
                                                    if (e.target === overlay) cancel();
                                                });
                                                overlay.querySelector('[data-cancel]')?.addEventListener('click', cancel);
                                                overlay.querySelector('[data-confirm]')?.addEventListener('click', confirm);

                                                document.body.appendChild(overlay);
                                                animateIn();
                                            }}
                                            disabled={!canEdit}
                                            className={`text-xs rounded px-2 py-1 transition ${canEdit ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                                        >
                                            Löschen
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Edit mode for story (uses editingItemId === -1) */}
                    {editingItemId === -1 && (
                        <div className="space-y-3 z-50 relative">
                            <div className="flex items-start justify-between gap-4">
                                <textarea id="story-title-input" defaultValue={story.title || ''} placeholder="Story Title..." className="w-full text-3xl font-semibold rounded border border-gray-300 p-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                <div className="flex flex-col gap-2 ml-3">
                                    <button type="button" onClick={() => setEditOnboardingRequired((v) => !v)} className={`text-xs rounded px-3 py-1 transition ${editOnboardingRequired ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>
                                        {editOnboardingRequired ? 'Onboarding Pflicht' : 'Ohne Onboarding'}
                                    </button>
                                    <button
                                        id="story-save-btn"
                                        type="button"
                                        onClick={async () => {
                                            const saveBtn = document.getElementById('story-save-btn') as HTMLButtonElement | null;
                                            if (saveBtn) {
                                                saveBtn.disabled = true;
                                                saveBtn.innerText = 'Speichere...';
                                            }
                                            try {
                                                const titleEl = document.getElementById('story-title-input') as HTMLTextAreaElement | null;
                                                const subtitleEl = document.getElementById('story-subtitle-input') as HTMLTextAreaElement | null;
                                                const payload: any = {};
                                                if (titleEl) payload.title = titleEl.value;
                                                if (subtitleEl) payload.subtitle = subtitleEl.value;
                                                payload.onboardingRequired = !!editOnboardingRequired;
                                                const res = await fetch(`/api/stories/${story.id}`, {
                                                    method: 'PUT',
                                                    headers: { 'Content-Type': 'application/json' },
                                                    body: JSON.stringify(payload),
                                                });
                                                if (!res.ok) throw new Error('Speichern fehlgeschlagen');
                                                const updated = await res.json();
                                                setStory((prev) => (prev ? { ...prev, ...updated } : prev));
                                                setEditingItemId(null);
                                            } catch (e: any) {
                                                alert(e.message || 'Fehler beim Speichern');
                                                if (saveBtn) {
                                                    saveBtn.disabled = false;
                                                    saveBtn.innerText = 'Speichern';
                                                }
                                            }
                                        }}
                                        className="text-xs rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700 transition"
                                    >
                                        Speichern
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            // reset inputs to story values and exit edit mode
                                            const titleEl = document.getElementById('story-title-input') as HTMLTextAreaElement | null;
                                            const subtitleEl = document.getElementById('story-subtitle-input') as HTMLTextAreaElement | null;
                                            if (titleEl) titleEl.value = story.title || '';
                                            if (subtitleEl) subtitleEl.value = story.subtitle || '';
                                            setEditingItemId(null);
                                        }}
                                        className="text-xs rounded bg-gray-100 px-3 py-1 text-gray-600 hover:bg-gray-200 transition"
                                    >
                                        Abbrechen
                                    </button>
                                </div>
                            </div>

                            <textarea id="story-subtitle-input" defaultValue={story.subtitle || ''} placeholder="Story Untertitel..." className="w-full rounded border border-gray-300 p-2 resize-y text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />

                            <div className="mt-1 text-xs text-slate-600">
                                {story.createdAt && <span>Created: {new Date(story.createdAt).toLocaleString()}</span>}
                                {story.updatedAt && <span className="ml-3">Updated: {new Date(story.updatedAt).toLocaleString()}</span>}
                            </div>
                        </div>
                    )}
                </div>

                <section>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                        <h2 className="text-xl font-medium">Items</h2>
                        {story.storyItems.length > 1 && <span className={`text-xs ${reorderSaving ? 'text-blue-600' : dragDisabled ? 'text-slate-400' : 'text-slate-600'}`}>{dragHint}</span>}
                    </div>
                    {reorderError && <p className="mb-3 text-xs text-red-600">{reorderError}</p>}
                    {noItems && canEdit && (
                        <div className="mb-4 rounded border border-dashed border-gray-300 bg-white p-4 sm:p-5 space-y-3">
                            <div className="text-sm font-medium text-slate-800">Noch keine Story-Items</div>
                            <p className="text-xs text-slate-600">Erzeuge automatisch eine komplette Dialogstrecke. Einstieg, Steigerung und Abschluss basieren auf Titel, Untertitel und Beschreibung.</p>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <label className="flex items-center gap-2 text-xs text-slate-600">
                                    Anzahl der Story-Items (inkl. Pfade)
                                    <select value={bulkGenerateCount} onChange={(e) => setBulkGenerateCount(Number(e.target.value))} disabled={bulkGenerating} className="h-9 rounded border border-gray-300 bg-white px-2 text-sm focus:border-blue-500 focus:ring-blue-500 disabled:bg-gray-100">
                                        {[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((num) => (
                                            <option key={num} value={num}>
                                                {num}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="flex items-center gap-2 text-xs text-slate-600">
                                    Sprachniveau
                                    <select value={bulkGenerateLevel} onChange={(e) => setBulkGenerateLevel(e.target.value)} disabled={bulkGenerating} className="h-9 rounded border border-gray-300 bg-white px-2 text-sm focus:border-blue-500 focus:ring-blue-500 disabled:bg-gray-100">
                                        {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
                                            <option key={lvl} value={lvl}>
                                                {lvl}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <button
                                    type="button"
                                    onClick={handleGenerateInitialItems}
                                    disabled={bulkGenerating || !descriptionAvailable}
                                    className={`text-xs rounded px-3 py-2 transition ${bulkGenerating ? 'bg-blue-300 text-white cursor-wait' : !descriptionAvailable ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                                >
                                    {bulkGenerating ? 'Generiere Story...' : 'Story mit KI erstellen'}
                                </button>
                            </div>
                            {bulkGenerateError ? (
                                <p className="text-xs text-red-600">{bulkGenerateError}</p>
                            ) : !descriptionAvailable ? (
                                <p className="text-xs text-slate-500">Erstelle zuerst eine Story-Beschreibung, damit die KI den Dialog planen kann.</p>
                            ) : (
                                <p className="text-xs text-slate-500">Die KI sorgt für einen freundlichen Einstieg, abwechslungsreiche Aufgaben und ein klares Ende.</p>
                            )}
                        </div>
                    )}
                    <ol className="list-none pl-0 ml-0 space-y-4 mb-20 relative">
                        {story.storyItems.map((item: StoryItemWithBranches, idx: number) => {
                            const dragProps = dragDisabled
                                ? undefined
                                : {
                                      draggable: true,
                                      onDragStart: (event: DragEvent<HTMLLIElement>) => handleDragStart(event, item.id),
                                      onDragEnter: () => handleDragEnter(item.id),
                                      onDragOver: handleDragOver,
                                      onDrop: (event: DragEvent<HTMLLIElement>) => handleDrop(event, item.id),
                                      onDragEnd: handleDragEnd,
                                      isDragging: draggingId === item.id,
                                      isDragOver: dragOverId === item.id && draggingId !== item.id,
                                  };
                            return (
                                <StoryItemCard
                                    key={item.id}
                                    item={item}
                                    index={idx + 1}
                                    editingItemId={editingItemId}
                                    setEditingItemId={setEditingItemId}
                                    creating={creating}
                                    dragProps={dragProps}
                                    onItemUpdated={handleItemUpdated}
                                    onItemDeleted={handleItemDeleted}
                                    onCreateBranchItem={handleCreateBranchItem}
                                    reloadStory={reloadStory}
                                    storyMeta={{
                                        title: story.title,
                                        subtitle: story.subtitle,
                                        description: (story as any).description,
                                        onboardingRequired: story.onboardingRequired,
                                    }}
                                    languageData={languageData}
                                    detectingLevel={detectingLevel}
                                    onDetectLanguageLevel={handleDetectLanguageLevel}
                                    getLevelColorClass={getLevelColorClass}
                                    readOnly={!canEdit}
                                />
                            );
                        })}

                        {draggingId !== null && !dragDisabled && (
                            <li
                                className={`rounded border border-dashed px-4 py-3 text-center text-xs transition ${dragOverEnd ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-gray-300 text-slate-500'}`}
                                onDragEnter={() => {
                                    if (draggingId !== null) setDragOverEnd(true);
                                }}
                                onDragLeave={() => setDragOverEnd(false)}
                                onDragOver={(e) => {
                                    handleDragOver(e);
                                    setDragOverEnd(true);
                                }}
                                onDrop={(e) => {
                                    setDragOverEnd(false);
                                    handleDropToEnd(e);
                                }}
                                onDragEnd={() => {
                                    setDragOverEnd(false);
                                    handleDragEnd();
                                }}
                            >
                                Hier ablegen, um das Item ans Ende zu verschieben
                            </li>
                        )}

                        {/* Neues Item nur, wenn kein Edit aktiv */}
                        {canEdit && !editingItemId && !creating && (
                            <li>
                                <button type="button" onClick={() => setCreating(true)} className="w-full rounded border-2 border-dashed border-gray-300 px-4 py-6 text-sm text-slate-700 hover:border-blue-400 hover:text-blue-600 transition">
                                    + Neues Item hinzufügen
                                </button>
                            </li>
                        )}

                        {editingItemId && <li className="text-xs text-center text-gray-400 italic">Speichern oder Abbrechen des aktuellen Items, um ein neues hinzuzufügen.</li>}

                        {canEdit && !editingItemId && creating && (
                            <li className="rounded border p-3 sm:p-5 bg-white shadow-sm relative">
                                <div className="mb-2">
                                    <span className="text-[11px] rounded bg-blue-100 px-2 py-0.5 text-blue-600">Neues Item</span>
                                </div>
                                <div className="flex gap-1 flex-nowrap w-full sm:absolute sm:right-5 sm:top-5 sm:w-auto">
                                    <button
                                        type="button"
                                        disabled={createSaving || kiLoading}
                                        onClick={handleGenerateByAI}
                                        className={`flex-1 w-full sm:flex-none sm:w-auto text-xs rounded px-2 py-2 transition ${createSaving || kiLoading ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                                    >
                                        {kiLoading ? 'KI erstellt…' : 'KI-Vorschlag'}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={createSaving || createRequiredMissing}
                                        onClick={handleCreateNewItem}
                                        className={`flex-1 w-full sm:flex-none sm:w-auto text-xs rounded px-2 py-2 transition ${createSaving || createRequiredMissing ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-green-600 text-white hover:bg-green-700'} disabled:opacity-50`}
                                    >
                                        {createSaving ? 'Speichere...' : 'Speichern'}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={createSaving}
                                        onClick={() => {
                                            setNewItemForm(emptyItemForm);
                                            setCreating(false);
                                            setCreateError(null);
                                        }}
                                        className="flex-1 w-full sm:flex-none sm:w-auto text-xs rounded bg-gray-100 px-2 py-2 text-gray-600 hover:bg-gray-200 transition"
                                    >
                                        Abbrechen
                                    </button>
                                </div>

                                {createError && <div className="mb-3 text-xs text-red-600">{createError}</div>}
                                {kiError && <div className="mb-3 text-xs text-red-600">{kiError}</div>}

                                {createRequiredMissing && <div className="mb-3 text-xs text-red-600">{newItemForm.isBranchingPoint ? 'Instruction, Expected Result und beide Pfad-Expected-Results sind Pflichtfelder.' : 'Instruction und Expected Result sind Pflichtfelder.'}</div>}

                                <div className="space-y-4">
                                    <EditableField label="Instruction" value={newItemForm.instructionText} onChange={(v) => setNewItemForm((f) => ({ ...f, instructionText: v }))} />
                                    <EditableField label="Expected Result" value={newItemForm.talkToAssistantExpectedResult} onChange={(v) => setNewItemForm((f) => ({ ...f, talkToAssistantExpectedResult: v }))} />
                                    <div className="rounded border border-indigo-100 bg-indigo-50 p-3 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Branching (Pfad A/B)</div>
                                            <button
                                                type="button"
                                                onClick={() => setNewItemForm((f) => ({ ...f, isBranchingPoint: !f.isBranchingPoint }))}
                                                className={`text-[11px] rounded px-2 py-1 transition ${newItemForm.isBranchingPoint ? 'bg-indigo-600 text-white' : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50'}`}
                                            >
                                                {newItemForm.isBranchingPoint ? 'Aktiv' : 'Inaktiv'}
                                            </button>
                                        </div>
                                        {newItemForm.isBranchingPoint && (
                                            <div className="grid gap-3 md:grid-cols-2">
                                                <EditableField label="Expected Result Pfad A" value={newItemForm.decisionExpectedResultA} onChange={(v) => setNewItemForm((f) => ({ ...f, decisionExpectedResultA: v }))} />
                                                <EditableField label="Expected Result Pfad B" value={newItemForm.decisionExpectedResultB} onChange={(v) => setNewItemForm((f) => ({ ...f, decisionExpectedResultB: v }))} />
                                            </div>
                                        )}
                                        <p className="text-[11px] text-indigo-700">Wenn die Verzweigung aktiv ist, führen die beiden Expected Results nach diesem Item in den Pfad A oder Pfad B.</p>
                                    </div>
                                    <div className="flex items-center justify-between rounded border border-emerald-100 bg-emerald-50 px-3 py-2">
                                        <div>
                                            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Smalltalk erlauben</div>
                                            <p className="text-[11px] text-emerald-700">Wenn aktiv, wird Smalltalk des Gastes akzeptiert.</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setNewItemForm((f) => ({ ...f, allowSmalltalk: !f.allowSmalltalk }))}
                                            className={`text-[11px] rounded px-2 py-1 transition ${newItemForm.allowSmalltalk ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-100'}`}
                                        >
                                            {newItemForm.allowSmalltalk ? 'Aktiv' : 'Inaktiv'}
                                        </button>
                                    </div>
                                    <EditableField label="Success" value={newItemForm.successText} onChange={(v) => setNewItemForm((f) => ({ ...f, successText: v }))} />
                                    <EditableField label="Help" value={newItemForm.helpText} onChange={(v) => setNewItemForm((f) => ({ ...f, helpText: v }))} />
                                    <EditableField label="Error" value={newItemForm.errorText} onChange={(v) => setNewItemForm((f) => ({ ...f, errorText: v }))} />
                                </div>
                            </li>
                        )}
                    </ol>
                </section>
            </div>
        </main>
    );
}

type StoryItemCardDragProps = {
    draggable: boolean;
    onDragStart: (event: DragEvent<HTMLLIElement>) => void;
    onDragEnter: (event: DragEvent<HTMLLIElement>) => void;
    onDragOver: (event: DragEvent<HTMLLIElement>) => void;
    onDrop: (event: DragEvent<HTMLLIElement>) => void;
    onDragEnd: () => void;
    isDragging: boolean;
    isDragOver: boolean;
};

type StoryMeta = { title: string; subtitle?: string | null; description?: string | null; onboardingRequired?: boolean };

type StoryItemCardProps = {
    item: StoryItemWithBranches;
    index: number;
    editingItemId: number | null;
    setEditingItemId: (id: number | null) => void;
    creating: boolean;
    dragProps?: StoryItemCardDragProps;
    variant?: 'main' | 'branch';
    branchPath?: BranchPath;
    onItemUpdated: (item: StoryItemWithBranches) => void;
    onItemDeleted: (id: number) => void;
    onCreateBranchItem?: (parentId: number, path: BranchPath, payload: { instructionText: string; talkToAssistantExpectedResult: string; successText?: string; helpText?: string; errorText?: string }) => Promise<void>;
    reloadStory?: (opts?: { silent?: boolean }) => Promise<void> | void;
    storyMeta?: StoryMeta;
    languageData: Record<number, { level: string; reason?: string }>;
    detectingLevel: Record<number, boolean>;
    onDetectLanguageLevel: (itemId: number) => void;
    getLevelColorClass: (level: string) => string;
    readOnly?: boolean;
};

function StoryItemCard({
    item,
    index,
    editingItemId,
    setEditingItemId,
    creating,
    dragProps,
    variant = 'main',
    branchPath,
    onItemUpdated,
    onItemDeleted,
    onCreateBranchItem,
    reloadStory,
    storyMeta,
    languageData,
    detectingLevel,
    onDetectLanguageLevel,
    getLevelColorClass,
    readOnly = false,
}: StoryItemCardProps) {
    const [showFeedback, setShowFeedback] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [modalIn, setModalIn] = useState(false);
    const [branchError, setBranchError] = useState<{ A?: string; B?: string }>({});
    const [branchSaving, setBranchSaving] = useState<{ A: boolean; B: boolean }>({ A: false, B: false });
    const [branchForms, setBranchForms] = useState<Record<BranchPath, { instructionText: string; talkToAssistantExpectedResult: string; successText: string; helpText: string; errorText: string }>>({
        A: { instructionText: '', talkToAssistantExpectedResult: '', successText: '', helpText: '', errorText: '' },
        B: { instructionText: '', talkToAssistantExpectedResult: '', successText: '', helpText: '', errorText: '' },
    });
    const branchFormRefs = useRef<Record<BranchPath, { instruction?: HTMLTextAreaElement | null; expected?: HTMLTextAreaElement | null }>>({
        A: { instruction: null, expected: null },
        B: { instruction: null, expected: null },
    });
    const [branchFormVisible, setBranchFormVisible] = useState<Record<BranchPath, boolean>>({ A: false, B: false });
    const [branchKiLoading, setBranchKiLoading] = useState<Record<BranchPath, boolean>>({ A: false, B: false });
    const [branchKiError, setBranchKiError] = useState<Record<BranchPath, string | null>>({ A: null, B: null });
    const [branchFeedback, setBranchFeedback] = useState<Record<BranchPath, { successText: string; helpText: string; errorText: string }>>({
        A: { successText: '', helpText: '', errorText: '' },
        B: { successText: '', helpText: '', errorText: '' },
    });

    const isBranchItem = variant === 'branch';
    const branchLabel = branchPath ?? (item.branchPath === StoryBranchPath.A ? 'A' : item.branchPath === StoryBranchPath.B ? 'B' : undefined);
    const editing = editingItemId === item.id;
    const anotherEditing = editingItemId !== null && !editing;

    const [form, setForm] = useState({
        instructionText: item.instructionText || '',
        talkToAssistantExpectedResult: item.talkToAssistantExpectedResult || '',
        successText: item.successText || '',
        helpText: item.helpText || '',
        errorText: item.errorText || '',
        allowSmalltalk: Boolean((item as any).allowSmalltalk),
        isBranchingPoint: Boolean(item.isBranchingPoint),
        decisionExpectedResultA: item.decisionExpectedResultA || '',
        decisionExpectedResultB: item.decisionExpectedResultB || '',
    });
    const instructionRef = useRef<HTMLTextAreaElement | null>(null);
    const expectedRef = useRef<HTMLTextAreaElement | null>(null);
    const decisionARef = useRef<HTMLTextAreaElement | null>(null);
    const decisionBRef = useRef<HTMLTextAreaElement | null>(null);
    const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();
    const [liveTranscript, setLiveTranscript] = useState('');
    const [testModalOpen, setTestModalOpen] = useState(false);
    const [testBusy, setTestBusy] = useState(false);
    const [testStatus, setTestStatus] = useState<'idle' | 'ready' | 'listening' | 'evaluating' | 'success' | 'playing'>('idle');
    const [testError, setTestError] = useState<string | null>(null);
    const [testReply, setTestReply] = useState<string | null>(null);
    const [testPath, setTestPath] = useState<'A' | 'B' | null>(null);
    const [evalStatus, setEvalStatus] = useState<'success' | 'help' | 'error' | null>(null);
    const speechVoice: 'echo' = 'echo';
    const speechRate = 1.05;
    const [conversation, setConversation] = useState<{ role: 'assistant' | 'user'; content: string }[]>([]);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioUrlRef = useRef<string | null>(null);
    const audioStopResolverRef = useRef<(() => void) | null>(null);
    const testAbortRef = useRef<boolean>(false);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const mediaChunksRef = useRef<Blob[]>([]);
    const transcriptSnapshotRef = useRef('');
    const liveTranscriptSnapshotRef = useRef('');
    const [externalRecording, setExternalRecording] = useState(false);

    useEffect(() => {
        if (!editing) {
            // Beim Verlassen (z.B. Cancel von außen) Formular zurücksetzen
            setForm({
                instructionText: item.instructionText || '',
                talkToAssistantExpectedResult: item.talkToAssistantExpectedResult || '',
                successText: item.successText || '',
                helpText: item.helpText || '',
                errorText: item.errorText || '',
                allowSmalltalk: Boolean((item as any).allowSmalltalk),
                isBranchingPoint: variant === 'branch' ? false : Boolean(item.isBranchingPoint),
                decisionExpectedResultA: item.decisionExpectedResultA || '',
                decisionExpectedResultB: item.decisionExpectedResultB || '',
            });
            setModalIn(false);
        } else {
            // trigger animate-in auf Mount
            requestAnimationFrame(() => setModalIn(true));
        }
        // resize all textareas to content
        autoResize(instructionRef.current);
        autoResize(expectedRef.current);
        autoResize(decisionARef.current);
        autoResize(decisionBRef.current);
        setBranchFeedback({
            A: {
                successText: branchItemsByPath.A[0]?.successText || '',
                helpText: branchItemsByPath.A[0]?.helpText || '',
                errorText: branchItemsByPath.A[0]?.errorText || '',
            },
            B: {
                successText: branchItemsByPath.B[0]?.successText || '',
                helpText: branchItemsByPath.B[0]?.helpText || '',
                errorText: branchItemsByPath.B[0]?.errorText || '',
            },
        });
    }, [editing, item.id, item.instructionText, item.talkToAssistantExpectedResult, item.successText, item.helpText, item.errorText, item.isBranchingPoint, item.decisionExpectedResultA, item.decisionExpectedResultB, variant]);

    useEffect(() => {
        (['A', 'B'] as BranchPath[]).forEach((p) => {
            if (branchFormVisible[p]) {
                autoResize(branchFormRefs.current[p].instruction || null);
                autoResize(branchFormRefs.current[p].expected || null);
            }
        });
    }, [branchForms, branchFormVisible]);

    useEffect(() => {
        (['A', 'B'] as BranchPath[]).forEach((p) => {
            if (branchFormVisible[p]) {
                autoResize(branchFormRefs.current[p].instruction || null);
                autoResize(branchFormRefs.current[p].expected || null);
            }
        });
    }, [branchForms, branchFormVisible]);

    useEffect(() => {
        setLiveTranscript(transcript);
    }, [transcript]);

    useEffect(() => {
        transcriptSnapshotRef.current = transcript;
    }, [transcript]);

    useEffect(() => {
        liveTranscriptSnapshotRef.current = liveTranscript;
    }, [liveTranscript]);

    useEffect(() => {
        return () => {
            stopAudio();
            cleanupMediaCapture();
            SpeechRecognition.stopListening();
        };
    }, []);

    const branchChildren = item.branchChildren || [];
    const branchItemsByPath: Record<BranchPath, StoryItemWithBranches[]> = {
        A: branchChildren.filter((c) => c.branchPath === StoryBranchPath.A),
        B: branchChildren.filter((c) => c.branchPath === StoryBranchPath.B),
    };

    const initialBranchFeedback: Record<BranchPath, { successText: string; helpText: string; errorText: string }> = {
        A: {
            successText: branchItemsByPath.A[0]?.successText || '',
            helpText: branchItemsByPath.A[0]?.helpText || '',
            errorText: branchItemsByPath.A[0]?.errorText || '',
        },
        B: {
            successText: branchItemsByPath.B[0]?.successText || '',
            helpText: branchItemsByPath.B[0]?.helpText || '',
            errorText: branchItemsByPath.B[0]?.errorText || '',
        },
    };

    const hasFeedback = !!((editing ? form.successText : item.successText) || (editing ? form.helpText : item.helpText) || (editing ? form.errorText : item.errorText));

    const branchFeedbackChanged =
        form.isBranchingPoint &&
        (branchFeedback.A.successText !== initialBranchFeedback.A.successText ||
            branchFeedback.A.helpText !== initialBranchFeedback.A.helpText ||
            branchFeedback.A.errorText !== initialBranchFeedback.A.errorText ||
            branchFeedback.B.successText !== initialBranchFeedback.B.successText ||
            branchFeedback.B.helpText !== initialBranchFeedback.B.helpText ||
            branchFeedback.B.errorText !== initialBranchFeedback.B.errorText);

    const dirty =
        form.instructionText !== (item.instructionText || '') ||
        form.talkToAssistantExpectedResult !== (item.talkToAssistantExpectedResult || '') ||
        form.successText !== (item.successText || '') ||
        form.helpText !== (item.helpText || '') ||
        form.errorText !== (item.errorText || '') ||
        form.allowSmalltalk !== Boolean((item as any).allowSmalltalk) ||
        form.isBranchingPoint !== Boolean(item.isBranchingPoint) ||
        form.decisionExpectedResultA !== (item.decisionExpectedResultA || '') ||
        form.decisionExpectedResultB !== (item.decisionExpectedResultB || '') ||
        branchFeedbackChanged;

    // Pflichtfeld-Validierung: Instruction und Expected Result müssen gesetzt sein, bei Verzweigung auch A/B
    const requiredMissing = form.isBranchingPoint ? form.instructionText.trim() === '' || form.decisionExpectedResultA.trim() === '' || form.decisionExpectedResultB.trim() === '' : form.instructionText.trim() === '' || form.talkToAssistantExpectedResult.trim() === '';
    const speechInputAvailable = supportsExternalTranscription() || browserSupportsSpeechRecognition;
    const recordingActive = externalRecording || listening;

    async function createBranchItem(path: BranchPath) {
        if (!onCreateBranchItem || readOnly) return;
        setBranchError((prev) => ({ ...prev, [path]: undefined }));
        const data = branchForms[path];
        if (data.instructionText.trim() === '' || data.talkToAssistantExpectedResult.trim() === '') {
            setBranchError((prev) => ({ ...prev, [path]: 'Instruction und Expected Result sind Pflichtfelder.' }));
            return;
        }
        setBranchSaving((prev) => ({ ...prev, [path]: true }));
        try {
            await onCreateBranchItem(item.id, path, data);
            setBranchForms((prev) => ({
                ...prev,
                [path]: { instructionText: '', talkToAssistantExpectedResult: '', successText: '', helpText: '', errorText: '' },
            }));
            if (reloadStory) void reloadStory({ silent: true });
        } catch (e: any) {
            setBranchError((prev) => ({ ...prev, [path]: e?.message || 'Fehler beim Anlegen' }));
        } finally {
            setBranchSaving((prev) => ({ ...prev, [path]: false }));
        }
    }

    async function handleGenerateBranchSuggestion(path: BranchPath) {
        if (branchKiLoading[path] || readOnly) return;
        setBranchKiError((prev) => ({ ...prev, [path]: null }));
        setBranchKiLoading((prev) => ({ ...prev, [path]: true }));
        try {
            const expected = path === 'A' ? item.decisionExpectedResultA : item.decisionExpectedResultB;
            const existing = branchItemsByPath[path] || [];
            const payload = {
                story: {
                    title: storyMeta?.title ? `${storyMeta.title} – Pfad ${path}` : `Pfad ${path}`,
                    subtitle: storyMeta?.subtitle ?? undefined,
                    description: storyMeta?.description ? `${storyMeta.description}\n\nKontext Pfad ${path}: folgt auf Expected Result "${expected || ''}"` : `Pfad ${path} folgt auf Expected Result "${expected || ''}"`,
                    onboardingRequired: storyMeta?.onboardingRequired ?? false,
                    items: [
                        {
                            orderNumber: 0,
                            instructionText: `Pfad ${path}: Folge auf die Entscheidung mit Expected Result "${expected || ''}"`,
                            talkToAssistantExpectedResult: expected || '',
                        },
                        ...existing.map((it) => ({
                            orderNumber: it.orderNumber,
                            instructionText: it.instructionText,
                            talkToAssistantExpectedResult: it.talkToAssistantExpectedResult,
                            successText: it.successText,
                            errorText: it.errorText,
                            helpText: it.helpText,
                        })),
                    ],
                },
            };
            const res = await fetch('/api/story-items/suggest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'KI-Vorschlag fehlgeschlagen');
            const sug = data?.suggestion;
            if (!sug) throw new Error('Kein Vorschlag erhalten');
            setBranchForms((prev) => ({
                ...prev,
                [path]: {
                    instructionText: String(sug.instructionText || ''),
                    talkToAssistantExpectedResult: String(sug.talkToAssistantExpectedResult || ''),
                    successText: String(sug.successText || ''),
                    helpText: String(sug.helpText || ''),
                    errorText: String(sug.errorText || ''),
                },
            }));
        } catch (e: any) {
            setBranchKiError((prev) => ({ ...prev, [path]: e?.message || 'Fehler bei der KI-Erstellung' }));
        } finally {
            setBranchKiLoading((prev) => ({ ...prev, [path]: false }));
        }
    }

    function stopAudio() {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
        }
        if (audioUrlRef.current) {
            URL.revokeObjectURL(audioUrlRef.current);
            audioUrlRef.current = null;
        }
        if (audioStopResolverRef.current) {
            audioStopResolverRef.current();
            audioStopResolverRef.current = null;
        }
    }

    function cleanupMediaCapture() {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.ondataavailable = null;
            mediaRecorderRef.current.onstop = null;
            mediaRecorderRef.current.onerror = null;
            mediaRecorderRef.current = null;
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
        }
        mediaChunksRef.current = [];
        setExternalRecording(false);
    }

    function supportsExternalTranscription() {
        return typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
    }

    function getPreferredAudioMimeType() {
        if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';

        const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
        return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) || '';
    }

    async function stopBrowserSpeechRecognitionForFallback() {
        if (!browserSupportsSpeechRecognition) return;
        SpeechRecognition.stopListening();
        await new Promise((resolve) => window.setTimeout(resolve, 150));
    }

    async function transcribeAudioBlob(audioBlob: Blob) {
        const extension = audioBlob.type.includes('ogg') ? 'ogg' : audioBlob.type.includes('mp4') ? 'mp4' : 'webm';
        const formData = new FormData();
        formData.append('file', new File([audioBlob], `story-item-test.${extension}`, { type: audioBlob.type || 'audio/webm' }));
        formData.append('model', 'gpt-4o-transcribe');
        formData.append('language', 'de');

        const res = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData,
        });

        const data = await res.json().catch((): null => null);
        if (!res.ok) throw new Error(data?.error || 'Transkription fehlgeschlagen');

        const text = typeof data?.text === 'string' ? data.text.trim() : '';
        if (!text) throw new Error('Keine Transkription erhalten.');
        return text;
    }

    async function transcribeWithServerOrBrowserFallback(audioBlob: Blob) {
        let browserTranscript = '';

        try {
            await stopBrowserSpeechRecognitionForFallback();
            browserTranscript = (transcriptSnapshotRef.current || liveTranscriptSnapshotRef.current || '').trim();
            const serverTranscript = await transcribeAudioBlob(audioBlob);
            setLiveTranscript(serverTranscript);
            await submitTranscript(serverTranscript);
        } catch (e: any) {
            if (!browserTranscript) {
                browserTranscript = (transcriptSnapshotRef.current || liveTranscriptSnapshotRef.current || '').trim();
            }

            if (browserTranscript) {
                setLiveTranscript(browserTranscript);
                await submitTranscript(browserTranscript);
                setTestError(`Server-Transkription fehlgeschlagen, Browser-Fallback verwendet: ${e?.message || 'Unbekannter Fehler'}`);
                return;
            }

            throw e;
        } finally {
            cleanupMediaCapture();
            resetTranscript();
        }
    }

    async function startExternalRecording() {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = getPreferredAudioMimeType();
        const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

        mediaStreamRef.current = stream;
        mediaRecorderRef.current = recorder;
        mediaChunksRef.current = [];
        setExternalRecording(true);

        recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
                mediaChunksRef.current.push(event.data);
            }
        };

        recorder.onerror = () => {
            cleanupMediaCapture();
            setTestError('Audioaufnahme fehlgeschlagen. Browser-Fallback wird verwendet.');
        };

        recorder.onstop = async () => {
            const audioBlob = new Blob(mediaChunksRef.current, { type: recorder.mimeType || mimeType || 'audio/webm' });
            if (testAbortRef.current) {
                cleanupMediaCapture();
                return;
            }

            if (!audioBlob.size) {
                cleanupMediaCapture();
                setTestError('Keine Audioaufnahme erkannt.');
                setTestStatus('ready');
                return;
            }

            setTestStatus('evaluating');

            try {
                await transcribeWithServerOrBrowserFallback(audioBlob);
            } catch (e: any) {
                cleanupMediaCapture();
                setTestError(e?.message || 'Transkription fehlgeschlagen.');
                setTestStatus('ready');
            }
        };

        recorder.start();

        if (browserSupportsSpeechRecognition) {
            resetTranscript();
            setLiveTranscript('');
            SpeechRecognition.startListening({ continuous: true, language: 'de-DE' });
        }
    }

    async function startBrowserFallbackRecording() {
        if (!browserSupportsSpeechRecognition) {
            setTestError('Browser unterstützt keine Sprachaufnahme.');
            return;
        }

        resetTranscript();
        setLiveTranscript('');
        SpeechRecognition.startListening({ continuous: true, language: 'de-DE' });
    }

    function chooseBrowserVoice() {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;

        const voices = window.speechSynthesis.getVoices();
        return (
            voices.find((candidate) => candidate.lang?.toLowerCase().startsWith('de')) ||
            voices.find((candidate) => candidate.lang?.toLowerCase().startsWith('en')) ||
            voices[0] ||
            null
        );
    }

    async function speakWithBrowser(text: string, rate: number) {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
            throw new Error('Keine Browser-Sprachausgabe verfügbar.');
        }

        window.speechSynthesis.cancel();

        await new Promise<void>((resolve, reject) => {
            const utterance = new SpeechSynthesisUtterance(text);
            const voice = chooseBrowserVoice();
            if (voice) utterance.voice = voice;
            utterance.lang = voice?.lang || 'de-DE';
            utterance.rate = rate;
            utterance.onend = () => resolve();
            utterance.onerror = () => reject(new Error('Browser-Sprachausgabe fehlgeschlagen.'));
            window.speechSynthesis.speak(utterance);
        });
    }

    async function speakText(text: string, voice: string = speechVoice, rate: number = speechRate) {
        if (!text) return;

        stopAudio();
        setTestError(null);

        try {
            const res = await fetch('/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, voice, speed: rate, model: 'gpt-4o-mini-tts', response_format: 'mp3' }),
            });

            if (!res.ok) {
                let errorMessage = 'TTS fehlgeschlagen';
                const contentType = res.headers.get('content-type') || '';
                if (contentType.includes('application/json')) {
                    const data = await res.json();
                    errorMessage = data?.error || errorMessage;
                } else {
                    const rawText = await res.text().catch(() => '');
                    if (rawText) errorMessage = rawText;
                }
                throw new Error(errorMessage);
            }

            const audioBlob = await res.blob();
            if (!audioBlob.size) throw new Error('Leere Audioantwort erhalten.');

            const objectUrl = URL.createObjectURL(audioBlob);
            audioUrlRef.current = objectUrl;
            const audio = new Audio(objectUrl);
            audioRef.current = audio;
            setTestStatus((prev) => (prev === 'idle' ? 'ready' : prev));
            await audio.play();
            await new Promise<void>((resolve) => {
                audioStopResolverRef.current = resolve;
                audio.onended = () => {
                    audioStopResolverRef.current = null;
                    resolve();
                };
                audio.onerror = () => {
                    audioStopResolverRef.current = null;
                    resolve();
                };
                audio.onpause = () => {
                    if (audioStopResolverRef.current) {
                        audioStopResolverRef.current();
                        audioStopResolverRef.current = null;
                    }
                };
            });
        } catch (e: any) {
            try {
                await speakWithBrowser(text, rate);
            } catch {
                setTestError(e?.message || 'Konnte Sprachausgabe nicht starten.');
            }
        } finally {
            if (audioUrlRef.current) {
                URL.revokeObjectURL(audioUrlRef.current);
                audioUrlRef.current = null;
            }
            audioRef.current = null;
        }
    }

    async function startTestFlow() {
        if (testBusy) return;
        testAbortRef.current = false;
        setTestBusy(true);
        setTestError(null);
        setTestReply(null);
        setTestPath(null);
        setEvalStatus(null);
        setConversation([]);
        setLiveTranscript('');
        resetTranscript();
        stopAudio();

        const instruction = item.instructionText || 'Keine Instruction hinterlegt.';
        try {
            setTestModalOpen(true);
            setTestStatus('playing');
            setConversation([{ role: 'assistant', content: instruction }]);
            await speakText(instruction, speechVoice, speechRate);
            if (!testAbortRef.current) {
                setTestStatus('ready');
            }
        } finally {
            setTestBusy(false);
        }
    }

    function closeTestModal() {
        testAbortRef.current = true;
        setTestModalOpen(false);
        setTestStatus('idle');
        setTestReply(null);
        setTestPath(null);
        setEvalStatus(null);
        setTestError(null);
        setConversation([]);
        setLiveTranscript('');
        resetTranscript();
        stopAudio();
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        }
        cleanupMediaCapture();
        SpeechRecognition.stopListening();
        setTestBusy(false);
    }

    async function submitTranscript(finalText: string) {
        const clean = finalText.trim();
        if (!clean) {
            setTestError('Keine Antwort erkannt.');
            setTestStatus('ready');
            return;
        }
        setTestError(null);
        setTestStatus('evaluating');
        try {
            const payload = { transcript: clean, history: [...conversation] };
            const res = await fetch(`/api/story-items/${item.id}/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Bewertung fehlgeschlagen');

            const nextConv = [...conversation, { role: 'user' as const, content: clean }, { role: 'assistant' as const, content: data.reply }];
            setConversation(nextConv);
            setTestReply(data.reply || '');
            const pathVal = data.path === 'A' || data.path === 'B' ? data.path : null;
            setTestPath(pathVal);
            const evalStatusNow: 'success' | 'help' | 'error' = data.status === 'success' ? 'success' : data.status === 'error' ? 'error' : 'help';
            setEvalStatus(evalStatusNow);
            await speakText(data.reply || '', speechVoice, speechRate);
            if (!testAbortRef.current) {
                setTestStatus(evalStatusNow === 'success' ? 'success' : 'ready');
            }
            resetTranscript();
            setLiveTranscript('');
        } catch (e: any) {
            setTestError(e?.message || 'Bewertung fehlgeschlagen.');
            setTestStatus('ready');
        }
    }

    async function toggleRecording() {
        setTestError(null);
        if (testAbortRef.current) return;
        if (!externalRecording && !listening) {
            setTestStatus('listening');
            setTestReply(null);
            try {
                if (supportsExternalTranscription()) {
                    await startExternalRecording();
                } else {
                    await startBrowserFallbackRecording();
                }
            } catch (e: any) {
                cleanupMediaCapture();
                if (browserSupportsSpeechRecognition) {
                    setTestError(`Server-Aufnahme nicht verfügbar, Browser-Fallback aktiv: ${e?.message || 'Unbekannter Fehler'}`);
                    await startBrowserFallbackRecording();
                } else {
                    setTestError(e?.message || 'Sprachaufnahme konnte nicht gestartet werden.');
                    setTestStatus('ready');
                }
            }
        } else if (externalRecording) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                mediaRecorderRef.current.stop();
            } else {
                cleanupMediaCapture();
                setTestStatus('ready');
            }
        } else {
            SpeechRecognition.stopListening();
            // kleines Delay, damit finaler Text ankommt
            setTimeout(() => submitTranscript(transcript || liveTranscript), 150);
        }
    }

    async function handleSave() {
        if (readOnly) {
            setError('Keine Berechtigung zum Bearbeiten');
            return;
        }
        setError(null);
        if (requiredMissing) {
            setError('Instruction und Expected Result sind Pflichtfelder.');
            return;
        }
        setSaving(true);
        try {
            const payload: any = { ...form };
            if (variant === 'branch') {
                payload.isBranchingPoint = false;
                delete payload.decisionExpectedResultA;
                delete payload.decisionExpectedResultB;
            }
            if (branchPath) payload.branchPath = branchPath;
            if (item.branchParentId) payload.branchParentId = item.branchParentId;
            // Wenn Branching aktiv: zuerst Branch-Feedback auf erstes Item je Pfad anwenden
            if (form.isBranchingPoint) {
                const updates: Promise<any>[] = [];
                (['A', 'B'] as BranchPath[]).forEach((path) => {
                    const child = branchItemsByPath[path][0];
                    if (child) {
                        updates.push(
                            fetch(`/api/story-items/${child.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    successText: branchFeedback[path].successText,
                                    helpText: branchFeedback[path].helpText,
                                    errorText: branchFeedback[path].errorText,
                                }),
                            }),
                        );
                    }
                });
                await Promise.all(updates);
            }

            const res = await fetch(`/api/story-items/${item.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (!res.ok) throw new Error('Speichern fehlgeschlagen');
            const updated = await res.json();
            let nextBranchChildren = item.branchChildren || [];
            if (form.isBranchingPoint && branchFeedbackChanged && nextBranchChildren.length > 0) {
                nextBranchChildren = nextBranchChildren.map((child) => {
                    if (child.branchPath === StoryBranchPath.A) {
                        return { ...child, successText: branchFeedback.A.successText, helpText: branchFeedback.A.helpText, errorText: branchFeedback.A.errorText };
                    }
                    if (child.branchPath === StoryBranchPath.B) {
                        return { ...child, successText: branchFeedback.B.successText, helpText: branchFeedback.B.helpText, errorText: branchFeedback.B.errorText };
                    }
                    return child;
                });
            }
            onItemUpdated({
                ...item,
                ...form,
                ...updated,
                branchChildren: nextBranchChildren,
            });
            if (reloadStory && (form.isBranchingPoint || branchFeedbackChanged)) {
                void reloadStory({ silent: true });
            }
            // animate out, dann schließen
            setModalIn(false);
            window.setTimeout(() => setEditingItemId(null), 200);
        } catch (e: any) {
            setError(e.message || 'Fehler');
        } finally {
            setSaving(false);
        }
    }

    function handleDelete() {
        if (readOnly) return;
        if (document.getElementById(`delete-modal-${item.id}`)) return;
        const overlay = document.createElement('div');
        overlay.id = `delete-modal-${item.id}`;
        overlay.className = 'fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4 sm:p-6 opacity-0 transition-opacity duration-200';

        overlay.innerHTML = `
            <div class="w-full max-w-sm rounded-none sm:rounded-lg bg-white shadow-lg border border-gray-200 transform opacity-0 scale-95 transition-all duration-200 ease-out max-h-[85vh] overflow-y-auto">
                <div class="px-4 sm:px-5 pt-4 pb-3 border-b border-gray-100">
                    <h2 class="text-sm font-semibold text-gray-800">Item löschen</h2>
                </div>
                <div class="px-4 sm:px-5 py-4 text-sm text-gray-600 space-y-3">
                    <p>Soll dieses Story-Item wirklich gelöscht werden?</p>
                    <div class="rounded bg-gray-50 px-3 py-2 text-xs text-slate-700">
                        Order: ${item.orderNumber ?? '-'}
                        ID: ${item.id}<br/>
                    </div>
                </div>
                <div class="px-4 sm:px-5 py-4 flex items-center justify-end gap-2 border-t border-gray-100">
                    <button data-cancel class="text-xs rounded bg-gray-100 px-3 h-8 text-gray-600 hover:bg-gray-200 transition">Abbrechen</button>
                    <button data-confirm class="text-xs rounded bg-red-600 px-3 h-8 text-white hover:bg-red-700 transition">Löschen</button>
                </div>
            </div>
        `;

        const modal = overlay.firstElementChild as HTMLDivElement;

        function animateIn() {
            requestAnimationFrame(() => {
                overlay.classList.remove('opacity-0');
                overlay.classList.add('opacity-100');
                modal.classList.remove('opacity-0', 'scale-95');
                modal.classList.add('opacity-100', 'scale-100');
            });
        }

        function animateOut(onDone: () => void) {
            overlay.classList.add('opacity-0');
            modal.classList.add('opacity-0', 'scale-95');
            let finished = false;
            const cleanup = () => {
                if (finished) return;
                finished = true;
                onDone();
            };
            const handler = (e: TransitionEvent) => {
                if (e.target === modal) cleanup();
            };
            modal.addEventListener('transitionend', handler, { once: true });
            window.setTimeout(cleanup, 350);
        }

        const cancel = () => {
            animateOut(() => overlay.remove());
        };

        const confirm = async () => {
            const confirmBtn = overlay.querySelector('[data-confirm]') as HTMLButtonElement | null;
            if (confirmBtn) {
                confirmBtn.disabled = true;
                confirmBtn.innerText = 'Lösche...';
            }
            setError(null);
            setDeleting(true);
            try {
                const res = await fetch(`/api/story-items/${item.id}`, { method: 'DELETE' });
                if (!res.ok) throw new Error('Löschen fehlgeschlagen');
                if (editing) setEditingItemId(null);
                onItemDeleted(item.id);
                if (reloadStory) void reloadStory({ silent: true });
            } catch (e: any) {
                setError(e.message || 'Fehler');
            } finally {
                setDeleting(false);
                animateOut(() => overlay.remove());
            }
        };

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) cancel();
        });
        overlay.querySelector('[data-cancel]')?.addEventListener('click', cancel);
        overlay.querySelector('[data-confirm]')?.addEventListener('click', confirm);

        document.body.appendChild(overlay);
        animateIn();
    }

    if ((item as any)._deleted) {
        return null;
    }

    const liEditingClasses = editing ? 'relative ring-2 ring-blue-400 bg-white' : '';
    const groupClass = isBranchItem ? 'group-branch' : 'group-main';
    const baseClasses = `${groupClass} rounded border p-2 bg-white shadow-sm relative ${isBranchItem ? 'pl-3 border-l-4 border-amber-200' : ''}`;
    const draggingClasses = dragProps?.isDragging ? 'opacity-60 border-blue-400 ring-2 ring-blue-200' : dragProps?.isDragOver ? 'border-blue-200 ring-2 ring-blue-300' : '';

    return (
        <li
            className={`${baseClasses} ${liEditingClasses} ${draggingClasses} ${!editing && hasFeedback ? 'cursor-pointer' : ''}`}
            aria-expanded={showFeedback}
            aria-grabbed={dragProps ? dragProps.isDragging : undefined}
            draggable={dragProps?.draggable ?? false}
            onDragStart={dragProps?.onDragStart}
            onDragEnter={dragProps?.onDragEnter}
            onDragOver={dragProps?.onDragOver}
            onDrop={dragProps?.onDrop}
            onDragEnd={dragProps?.onDragEnd}
            onClick={(e) => {
                if (dragProps?.isDragging) return;
                if (editing || anotherEditing) return;
                const target = e.target as HTMLElement;
                if (target.closest('button, a, input, textarea, select, label, [role="button"]')) return;
                // Bei Branch-Items: Klicks im Branch-Bereich sollen das Feedback nicht togglen
                if (item.isBranchingPoint && target.closest('[data-branch-area]')) return;
                if (hasFeedback) setShowFeedback((v) => !v);
            }}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                    {dragProps?.draggable && (
                        <span className="text-lg leading-none text-slate-400 select-none cursor-grab active:cursor-grabbing" title="Zum Sortieren ziehen">
                            ::
                        </span>
                    )}
                    {branchLabel && <span className="text-[10px] rounded bg-amber-100 px-2 py-0.5 text-amber-700">Pfad {branchLabel}</span>}
                    {item.isBranchingPoint && <span className="text-[10px] rounded bg-indigo-100 px-2 py-0.5 text-indigo-700">Entscheidung</span>}
                    {(item as any).allowSmalltalk && <span className="text-[10px] rounded bg-emerald-100 px-2 py-0.5 text-emerald-700">Smalltalk erlaubt</span>}
                </div>

                <div className="flex items-center gap-2">
                    {!editing && (
                        <>
                            <button
                                type="button"
                                disabled={anotherEditing || creating || readOnly}
                                onClick={() => setEditingItemId(item.id)}
                                className={`text-xs rounded px-2 py-1 transition ${
                                    anotherEditing || creating || readOnly
                                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                        : isBranchItem
                                          ? 'bg-gray-100 text-gray-600 group-branch-hover:bg-blue-100 group-branch-hover:text-blue-700 hover:bg-blue-200'
                                          : 'bg-gray-100 text-gray-600 group-main-hover:bg-blue-100 group-main-hover:text-blue-700 hover:bg-blue-200'
                                }`}
                            >
                                Bearbeiten
                            </button>
                            {variant === 'branch' && (
                                <button
                                    type="button"
                                    disabled={anotherEditing || creating || readOnly}
                                    onClick={() => handleDelete()}
                                    className={`text-xs rounded px-2 py-1 transition ${
                                        anotherEditing || creating || readOnly
                                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                            : isBranchItem
                                              ? 'bg-gray-100 text-gray-600 group-branch-hover:bg-red-100 group-branch-hover:text-red-700 hover:bg-red-200'
                                              : 'bg-gray-100 text-gray-600 group-main-hover:bg-red-100 group-main-hover:text-red-700 hover:bg-red-200'
                                    }`}
                                >
                                    Löschen
                                </button>
                            )}
                            <button type="button" disabled={testBusy || readOnly} onClick={() => void startTestFlow()} className={`text-xs rounded px-2 py-1 transition ${testBusy || readOnly ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
                                {testBusy ? 'Startet...' : 'Testen'}
                            </button>
                            <button
                                type="button"
                                onClick={() => onDetectLanguageLevel(item.id)}
                                disabled={detectingLevel[item.id] || readOnly}
                                title={languageData[item.id]?.reason || ''}
                                className={`text-xs px-2 py-1 rounded transition font-semibold ${
                                    detectingLevel[item.id] || readOnly
                                        ? 'bg-gray-200 text-gray-400 cursor-wait'
                                        : languageData[item.id]?.level
                                          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                          : isBranchItem
                                            ? 'bg-gray-100 text-gray-600 group-branch-hover:bg-emerald-100 group-branch-hover:text-emerald-700 hover:bg-emerald-200'
                                            : 'bg-gray-100 text-gray-600 group-main-hover:bg-emerald-100 group-main-hover:text-emerald-700 hover:bg-emerald-200'
                                }`}
                            >
                                {detectingLevel[item.id] ? 'Analysiere...' : languageData[item.id]?.level || 'Sprachniveau prüfen'}
                            </button>
                        </>
                    )}

                    {editing && (
                        <>
                            <button
                                type="button"
                                disabled={!dirty || saving || requiredMissing || readOnly}
                                onClick={handleSave}
                                className={`text-xs rounded px-2 py-1 transition ${dirty && !requiredMissing && !readOnly ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                            >
                                {saving ? 'Speichere...' : 'Speichern'}
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => {
                                    setForm({
                                        instructionText: item.instructionText || '',
                                        talkToAssistantExpectedResult: item.talkToAssistantExpectedResult || '',
                                        successText: item.successText || '',
                                        helpText: item.helpText || '',
                                        errorText: item.errorText || '',
                                        allowSmalltalk: Boolean((item as any).allowSmalltalk),
                                        isBranchingPoint: variant === 'branch' ? false : Boolean(item.isBranchingPoint),
                                        decisionExpectedResultA: item.decisionExpectedResultA || '',
                                        decisionExpectedResultB: item.decisionExpectedResultB || '',
                                    });
                                    setEditingItemId(null);
                                }}
                                className="text-xs rounded bg-gray-100 px-2 py-1 text-gray-600 hover:bg-gray-200 transition"
                            >
                                Abbrechen
                            </button>
                        </>
                    )}

                    {/* Feedback-Toggle-Button entfernt – Toggle erfolgt per Klick auf das Item */}
                </div>
            </div>

            {error && <div className="mb-3 text-xs text-red-600">{error}</div>}

            {!editing && (
                <>
                    {item.instructionText ? (
                        <div className="mt-2 rounded border border-slate-200 bg-slate-50 p-3">
                            <div className="flex items-center justify-between mb-1">
                                <div className="text-xs font-semibold uppercase tracking-wide text-slate-700">Instruction</div>
                            </div>
                            <p className="text-sm text-black whitespace-pre-line">{item.instructionText}</p>
                        </div>
                    ) : (
                        <div className="mt-2 rounded border border-slate-100 bg-slate-50 p-3 text-sm text-slate-400">Keine Instruction angegeben.</div>
                    )}

                    {!item.isBranchingPoint &&
                        (item.talkToAssistantExpectedResult ? (
                            <div className="mt-2 rounded border border-amber-200 bg-amber-50 p-3">
                                <div className="text-xs font-semibold uppercase tracking-wide text-amber-700 mb-1">Expected Result</div>
                                <p className="text-sm text-black whitespace-pre-line">{item.talkToAssistantExpectedResult}</p>
                            </div>
                        ) : (
                            <div className="mt-2 rounded border border-amber-100 bg-amber-50 p-3 text-sm text-amber-500">Kein Expected Result angegeben.</div>
                        ))}

                    {item.isBranchingPoint && (
                        <div className="mt-2 grid gap-3 md:grid-cols-2">
                            <div className="rounded border border-indigo-200 bg-indigo-50 p-3">
                                <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700 mb-1">Expected Result Pfad A</div>
                                {item.decisionExpectedResultA ? <p className="text-sm text-black whitespace-pre-line">{item.decisionExpectedResultA}</p> : <p className="text-sm text-indigo-700">Noch nicht gesetzt.</p>}
                            </div>
                            <div className="rounded border border-indigo-200 bg-indigo-50 p-3">
                                <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700 mb-1">Expected Result Pfad B</div>
                                {item.decisionExpectedResultB ? <p className="text-sm text-black whitespace-pre-line">{item.decisionExpectedResultB}</p> : <p className="text-sm text-indigo-700">Noch nicht gesetzt.</p>}
                            </div>
                        </div>
                    )}

                    {hasFeedback && (
                        <div id={`feedback-${item.id}`} className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out ${showFeedback ? 'max-h-[500px] opacity-100 mt-4' : 'max-h-0 opacity-0'}`}>
                            <div className="rounded border border-gray-200 bg-gray-50 p-4 space-y-2">
                                <div className="text-xs font-semibold uppercase tracking-wide text-slate-700">Feedback</div>
                                {item.successText && (
                                    <p className="text-sm">
                                        <span className="font-medium text-green-600">Success: </span>
                                        <span className="text-black whitespace-pre-line">{item.successText}</span>
                                    </p>
                                )}
                                {item.helpText && (
                                    <p className="text-sm">
                                        <span className="font-medium text-emerald-600">Help: </span>
                                        <span className="text-black whitespace-pre-line">{item.helpText}</span>
                                    </p>
                                )}
                                {item.errorText && (
                                    <p className="text-sm">
                                        <span className="font-medium text-red-600">Error: </span>
                                        <span className="text-black whitespace-pre-line">{item.errorText}</span>
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {item.isBranchingPoint && (
                        <div className="mt-4 grid gap-3 md:grid-cols-2" data-branch-area>
                            {(['A', 'B'] as BranchPath[]).map((path) => {
                                const expected = path === 'A' ? item.decisionExpectedResultA : item.decisionExpectedResultB;
                                const list = branchItemsByPath[path] || [];
                                return (
                                    <div
                                        key={path}
                                        className="rounded border border-slate-200 bg-slate-50 p-3 space-y-3"
                                        onClick={(e) => {
                                            // Klicks im Pfad-Bereich sollen nicht das Feedback des Haupt-Items togglen
                                            e.stopPropagation();
                                        }}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="text-sm font-semibold text-slate-800">Pfad {path}</div>
                                            <span className="text-[11px] rounded bg-indigo-100 px-2 py-0.5 text-indigo-700">Abzweig</span>
                                        </div>
                                        {expected ? <p className="text-xs text-slate-700 whitespace-pre-line">Expected Result: {expected}</p> : <p className="text-xs text-amber-700">Kein Expected Result für Pfad {path} gepflegt.</p>}
                                        <p className="text-[11px] text-slate-500">Nach diesem Pfad geht es mit dem nächsten Haupt-Item weiter.</p>
                                        {list.length > 0 ? (
                                            <ol className="space-y-2 list-none">
                                                {list.map((child, childIdx) => (
                                                    <StoryItemCard
                                                        key={child.id}
                                                        item={child}
                                                        index={childIdx + 1}
                                                        variant="branch"
                                                        branchPath={path}
                                                        editingItemId={editingItemId}
                                                        setEditingItemId={setEditingItemId}
                                                        creating={creating}
                                                        onItemUpdated={onItemUpdated}
                                                        onItemDeleted={onItemDeleted}
                                                        onCreateBranchItem={onCreateBranchItem}
                                                        reloadStory={reloadStory}
                                                        storyMeta={storyMeta}
                                                        languageData={languageData}
                                                        detectingLevel={detectingLevel}
                                                        onDetectLanguageLevel={onDetectLanguageLevel}
                                                        getLevelColorClass={getLevelColorClass}
                                                        readOnly={readOnly}
                                                    />
                                                ))}
                                            </ol>
                                        ) : (
                                            <p className="text-xs text-slate-500 italic">Noch keine Items auf diesem Pfad.</p>
                                        )}
                                        {onCreateBranchItem && !readOnly && (
                                            <div className="space-y-2 rounded border border-dashed border-indigo-200 bg-white p-2">
                                                {branchError[path] && <div className="text-[11px] text-red-600">{branchError[path]}</div>}
                                                {branchFormVisible[path] ? (
                                                    <>
                                                        {branchKiError[path] && <div className="text-[11px] text-red-600">{branchKiError[path]}</div>}
                                                        <div className="flex flex-wrap gap-2 mb-2">
                                                            <button
                                                                type="button"
                                                                disabled={branchKiLoading[path] || branchSaving[path]}
                                                                onClick={() => void handleGenerateBranchSuggestion(path)}
                                                                className={`text-xs rounded px-2 py-1 transition ${branchKiLoading[path] || branchSaving[path] ? 'bg-gray-200 text-gray-500' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                                                            >
                                                                {branchKiLoading[path] ? 'KI erstellt…' : 'KI-Vorschlag'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => void createBranchItem(path)}
                                                                disabled={branchSaving[path] || anotherEditing || branchForms[path].instructionText.trim() === '' || branchForms[path].talkToAssistantExpectedResult.trim() === ''}
                                                                className={`text-xs rounded px-2 py-1 transition ${
                                                                    branchSaving[path] || anotherEditing || branchForms[path].instructionText.trim() === '' || branchForms[path].talkToAssistantExpectedResult.trim() === '' ? 'bg-gray-200 text-gray-500' : 'bg-green-600 text-white hover:bg-green-700'
                                                                }`}
                                                            >
                                                                {branchSaving[path] ? 'Speichere...' : 'Speichern'}
                                                            </button>
                                                            <button type="button" onClick={() => setBranchFormVisible((prev) => ({ ...prev, [path]: false }))} className="text-xs rounded px-2 py-1 bg-gray-50 text-gray-600 hover:bg-gray-200 transition">
                                                                Abbrechen
                                                            </button>
                                                        </div>
                                                        <textarea
                                                            ref={(el) => {
                                                                branchFormRefs.current[path].instruction = el;
                                                            }}
                                                            className="w-full rounded border border-gray-300 bg-white p-2 text-sm font-mono resize-none overflow-hidden min-h-[60px] focus:outline-none focus:ring-2 focus:ring-blue-200"
                                                            placeholder="Instruction..."
                                                            value={branchForms[path].instructionText}
                                                            onChange={(e) => setBranchForms((prev) => ({ ...prev, [path]: { ...prev[path], instructionText: e.target.value } }))}
                                                            onInput={(e) => autoResize(e.currentTarget)}
                                                        />
                                                        <textarea
                                                            ref={(el) => {
                                                                branchFormRefs.current[path].expected = el;
                                                            }}
                                                            className="w-full rounded border border-gray-300 bg-white p-2 text-sm font-mono resize-none overflow-hidden min-h-[60px] focus:outline-none focus:ring-2 focus:ring-amber-200"
                                                            placeholder="Expected Result..."
                                                            value={branchForms[path].talkToAssistantExpectedResult}
                                                            onChange={(e) => setBranchForms((prev) => ({ ...prev, [path]: { ...prev[path], talkToAssistantExpectedResult: e.target.value } }))}
                                                            onInput={(e) => autoResize(e.currentTarget)}
                                                        />
                                                    </>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setBranchFormVisible((prev) => ({ ...prev, [path]: true }))}
                                                        className="w-full rounded border-2 border-dashed border-gray-300 px-4 py-4 text-sm text-slate-700 hover:border-blue-400 hover:text-blue-600 transition"
                                                    >
                                                        + Neues Item für Pfad {path} hinzufügen
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            )}

            {testModalOpen && (
                <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 px-3 py-6" onClick={closeTestModal}>
                    <div className="w-full max-w-2xl rounded-lg bg-white shadow-xl border border-slate-200 relative overflow-hidden modal-fade-in" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                            <div>
                                <p className="text-xs uppercase tracking-wide text-slate-500">Story-Item testen</p>
                                <h3 className="text-lg font-semibold text-slate-900">Instruction anhören &amp; antworten</h3>
                            </div>
                            <span
                                className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                                    testStatus === 'success'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : testStatus === 'evaluating'
                                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                                          : testStatus === 'listening'
                                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                                            : testStatus === 'playing'
                                              ? 'bg-slate-50 text-slate-700 border-slate-200'
                                              : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                            >
                                {testStatus === 'playing' ? 'Spielt Instruction...' : testStatus === 'listening' ? 'Hört zu' : testStatus === 'evaluating' ? 'Bewertet...' : testStatus === 'success' ? 'Erfolgreich' : 'Bereit'}
                            </span>
                        </div>

                        <div className="p-4 space-y-3">
                            <div className="rounded bg-slate-50 border border-slate-100 p-4 space-y-2">
                                <div className="text-[11px] uppercase tracking-wide text-slate-600">Instruction</div>
                                <p className="text-base font-medium text-slate-900 whitespace-pre-line leading-relaxed">{item.instructionText}</p>
                            </div>
                            {!item.isBranchingPoint && item.talkToAssistantExpectedResult && (
                                <p className="text-xs text-slate-500">
                                    Erwartetes Ergebnis: <span className="font-medium text-slate-700">{item.talkToAssistantExpectedResult}</span>
                                </p>
                            )}

                            {!speechInputAvailable && <div className="text-xs text-red-600">Weder Server-Transkription noch Browser-Speech-to-Text sind verfügbar.</div>}

                            <div className="space-y-3">
                                <button
                                    type="button"
                                    onClick={() => void toggleRecording()}
                                    disabled={testStatus === 'playing' || testStatus === 'evaluating' || testStatus === 'success' || !speechInputAvailable}
                                    className={`w-full sm:w-auto rounded px-4 py-2 text-sm font-semibold text-white transition ${
                                        recordingActive ? 'bg-red-600 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'
                                    } ${testStatus === 'playing' || testStatus === 'evaluating' || testStatus === 'success' || !speechInputAvailable ? 'opacity-60 cursor-not-allowed' : ''}`}
                                >
                                    {recordingActive ? 'Aufnahme stoppen' : testStatus === 'success' ? 'Test abgeschlossen' : 'Antwort aufnehmen'}
                                </button>
                                <p className="text-xs text-slate-600 m-0">
                                    {testStatus === 'playing'
                                        ? 'Instruction wird abgespielt...'
                                        : testStatus === 'evaluating'
                                          ? 'Transkription und Bewertung laufen...'
                                          : recordingActive
                                            ? externalRecording
                                                ? 'Sprich jetzt. Audio wird extern transkribiert, Browser-STT läuft als Fallback mit.'
                                                : 'Sprich jetzt, klicke erneut zum Stoppen.'
                                            : 'Nach dem Anhören antworten.'}
                                </p>
                                <div className="rounded border border-slate-200 bg-slate-50 p-3 min-h-[64px]">
                                    <div className="text-[11px] uppercase tracking-wide text-slate-600 mb-1">Live-Transkript</div>
                                    <p className="text-sm text-slate-900 whitespace-pre-line">{liveTranscript || 'Noch nichts erkannt...'}</p>
                                </div>
                            </div>

                            {testReply && (
                                <div className={`rounded border p-3 ${evalStatus === 'success' ? 'border-emerald-200 bg-emerald-50' : evalStatus === 'error' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
                                    <div className="flex items-center justify-between mb-1">
                                        <div className={`text-[11px] uppercase tracking-wide ${evalStatus === 'success' ? 'text-emerald-700' : evalStatus === 'error' ? 'text-red-700' : 'text-amber-700'}`}>KI-Antwort</div>
                                        {testPath && (
                                            <span className={`text-[11px] rounded-full px-2 py-0.5 ${evalStatus === 'success' ? 'bg-emerald-100 text-emerald-700' : evalStatus === 'error' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>Pfad {testPath} wird eingeschlagen</span>
                                        )}
                                    </div>
                                    <p className={`text-sm whitespace-pre-line ${evalStatus === 'success' ? 'text-emerald-900' : evalStatus === 'error' ? 'text-red-900' : 'text-amber-900'}`}>{testReply}</p>
                                </div>
                            )}
                            {testError && <div className="text-sm text-red-600">{testError}</div>}
                        </div>

                        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-end gap-2">
                            <button onClick={closeTestModal} className="text-sm px-3 py-2 rounded bg-gray-100 text-gray-700 hover:bg-gray-200">
                                Schließen
                            </button>
                            {testStatus === 'success' && <span className="text-xs text-emerald-700 font-semibold">Test erfolgreich</span>}
                        </div>
                    </div>
                </div>
            )}

            {/* Modal editing: zentriertes Pop-up, blockiert Interaktion durch das globale Overlay oben */}
            {editing && (
                <div
                    className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-200 ${modalIn ? 'opacity-100 bg-black/40' : 'opacity-0 bg-black/0'}`}
                    onClick={() => {
                        // overlay click -> animate out und schließen
                        setModalIn(false);
                        window.setTimeout(() => setEditingItemId(null), 200);
                    }}
                >
                    <div
                        className={`relative w-full max-w-2xl rounded-none sm:rounded-lg bg-white p-4 sm:p-6 shadow-2xl transform transition-all duration-200 ease-out max-h-[85vh] overflow-hidden flex flex-col ${modalIn ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-0">
                            <h3 className="pb-2 text-lg border-b font-semibold">Item bearbeiten</h3>
                        </div>

                        <div className="flex-1 overflow-y-auto pr-1 min-h-0">
                            <div className="space-y-4">
                                {/* Zeige Validierungs-Hinweis, wenn Pflichtfelder fehlen */}
                                {requiredMissing && <div className="text-xs text-red-600">{form.isBranchingPoint ? 'Instruction sowie Expected Result Pfad A und B sind Pflichtfelder.' : 'Instruction und Expected Result sind Pflichtfelder.'}</div>}

                                {/* Markiere Pflichtfelder mit * im Label */}
                                <div>
                                    <div className="flex items-baseline justify-between">
                                        <div className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1 mt-2">
                                            Instruction <span className="text-red-600">*</span>
                                        </div>
                                    </div>
                                    <textarea
                                        ref={instructionRef}
                                        className={`w-full rounded border ${form.instructionText.trim() === '' ? 'border-red-300' : 'border-gray-300'} bg-white p-2 text-sm font-mono resize-none overflow-hidden min-h-[70px] focus:outline-none focus:ring-2 focus:ring-blue-200`}
                                        value={form.instructionText}
                                        onChange={(e) => setForm((f) => ({ ...f, instructionText: e.target.value }))}
                                        onInput={(e) => autoResize(e.currentTarget)}
                                        placeholder="Instruction eingeben..."
                                    />
                                </div>

                                {!form.isBranchingPoint && (
                                    <div>
                                        <div className="flex items-baseline justify-between">
                                            <div className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">
                                                Expected Result <span className="text-red-600">*</span>
                                            </div>
                                        </div>
                                        <textarea
                                            ref={expectedRef}
                                            className={`w-full rounded border ${form.talkToAssistantExpectedResult.trim() === '' ? 'border-red-300' : 'border-gray-300'} bg-white p-2 text-sm font-mono resize-none overflow-hidden min-h-[70px] focus:outline-none focus:ring-2 focus:ring-amber-200`}
                                            value={form.talkToAssistantExpectedResult}
                                            onChange={(e) => setForm((f) => ({ ...f, talkToAssistantExpectedResult: e.target.value }))}
                                            onInput={(e) => autoResize(e.currentTarget)}
                                            placeholder="Expected Result eingeben..."
                                        />
                                    </div>
                                )}

                                {variant === 'main' && (
                                    <div className="rounded border border-indigo-100 bg-indigo-50 p-3 space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Branching (Pfad A/B)</div>
                                            <button
                                                type="button"
                                                onClick={() => setForm((f) => ({ ...f, isBranchingPoint: !f.isBranchingPoint }))}
                                                className={`text-[11px] rounded px-2 py-1 transition ${form.isBranchingPoint ? 'bg-indigo-600 text-white' : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50'}`}
                                            >
                                                {form.isBranchingPoint ? 'Aktiv' : 'Inaktiv'}
                                            </button>
                                        </div>
                                        <p className="text-[11px] text-indigo-700">Wenn aktiv, entscheiden die beiden Expected Results, ob nach diesem Item Pfad A oder Pfad B genutzt wird.</p>
                                        {form.isBranchingPoint && (
                                            <div className="grid gap-3 md:grid-cols-2">
                                                <textarea
                                                    ref={decisionARef}
                                                    className={`w-full rounded border ${form.decisionExpectedResultA.trim() === '' ? 'border-red-300' : 'border-gray-300'} bg-white p-2 text-sm font-mono resize-none overflow-hidden min-h-[60px] focus:outline-none focus:ring-2 focus:ring-indigo-200`}
                                                    value={form.decisionExpectedResultA}
                                                    onChange={(e) => setForm((f) => ({ ...f, decisionExpectedResultA: e.target.value }))}
                                                    onInput={(e) => autoResize(e.currentTarget)}
                                                    placeholder="Expected Result Pfad A..."
                                                />
                                                <textarea
                                                    ref={decisionBRef}
                                                    className={`w-full rounded border ${form.decisionExpectedResultB.trim() === '' ? 'border-red-300' : 'border-gray-300'} bg-white p-2 text-sm font-mono resize-none overflow-hidden min-h-[60px] focus:outline-none focus:ring-2 focus:ring-indigo-200`}
                                                    value={form.decisionExpectedResultB}
                                                    onChange={(e) => setForm((f) => ({ ...f, decisionExpectedResultB: e.target.value }))}
                                                    onInput={(e) => autoResize(e.currentTarget)}
                                                    placeholder="Expected Result Pfad B..."
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                                <div className="flex items-center justify-between rounded border border-emerald-100 bg-emerald-50 px-3 py-2">
                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Smalltalk erlauben</div>
                                        <p className="text-[11px] text-emerald-700">Wenn aktiv, wird Smalltalk des Gastes akzeptiert.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setForm((f) => ({ ...f, allowSmalltalk: !f.allowSmalltalk }))}
                                        className={`text-[11px] rounded px-2 py-1 transition ${form.allowSmalltalk ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-100'}`}
                                    >
                                        {form.allowSmalltalk ? 'Aktiv' : 'Inaktiv'}
                                    </button>
                                </div>

                                {!form.isBranchingPoint && (
                                    <>
                                        <EditableField label="Success" value={form.successText} onChange={(v) => setForm((f) => ({ ...f, successText: v }))} />
                                        <EditableField label="Help" value={form.helpText} onChange={(v) => setForm((f) => ({ ...f, helpText: v }))} />
                                        <EditableField label="Error" value={form.errorText} onChange={(v) => setForm((f) => ({ ...f, errorText: v }))} />
                                    </>
                                )}

                                {form.isBranchingPoint && (
                                    <div className="grid gap-3 md:grid-cols-2">
                                        {(['A', 'B'] as BranchPath[]).map((path) => (
                                            <div key={path} className="rounded border border-amber-100 bg-amber-50 p-3 space-y-2">
                                                <div className="text-xs font-semibold uppercase tracking-wide text-amber-700">Feedback Pfad {path}</div>
                                                <EditableField label="Success" value={branchFeedback[path].successText} onChange={(v) => setBranchFeedback((prev) => ({ ...prev, [path]: { ...prev[path], successText: v } }))} />
                                                <EditableField label="Help" value={branchFeedback[path].helpText} onChange={(v) => setBranchFeedback((prev) => ({ ...prev, [path]: { ...prev[path], helpText: v } }))} />
                                                <EditableField label="Error" value={branchFeedback[path].errorText} onChange={(v) => setBranchFeedback((prev) => ({ ...prev, [path]: { ...prev[path], errorText: v } }))} />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {item.createdAt && (
                                    <div className="text-xs text-slate-600">
                                        Created: {new Date(item.createdAt).toLocaleString()}
                                        {dirty && <span className="ml-2 text-yellow-600">Änderungen nicht gespeichert</span>}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-5 bg-white">
                            <button
                                type="button"
                                disabled={deleting || saving}
                                onClick={() => {
                                    // Optional: Modal offen lassen; Bestätigungsdialog erscheint darüber.
                                    handleDelete();
                                }}
                                className="text-xs rounded border border-red-200 bg-red-50 px-3 py-1 text-red-700 transition hover:border-red-600 hover:bg-red-600 hover:text-white disabled:opacity-60 disabled:hover:border-red-200 disabled:hover:bg-red-50 disabled:hover:text-red-700"
                            >
                                {deleting ? 'Lösche...' : 'Löschen'}
                            </button>
                            <div className="flex flex-wrap items-center justify-end gap-2">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => {
                                        setForm({
                                            instructionText: item.instructionText || '',
                                            talkToAssistantExpectedResult: item.talkToAssistantExpectedResult || '',
                                            successText: item.successText || '',
                                            helpText: item.helpText || '',
                                            errorText: item.errorText || '',
                                            allowSmalltalk: Boolean((item as any).allowSmalltalk),
                                            isBranchingPoint: variant === 'branch' ? false : Boolean(item.isBranchingPoint),
                                            decisionExpectedResultA: item.decisionExpectedResultA || '',
                                            decisionExpectedResultB: item.decisionExpectedResultB || '',
                                        });
                                        setModalIn(false);
                                        window.setTimeout(() => setEditingItemId(null), 200);
                                    }}
                                    className="text-xs rounded bg-gray-100 px-3 py-1 text-gray-600 hover:bg-gray-200 transition"
                                >
                                    Abbrechen
                                </button>
                                <button
                                    type="button"
                                    disabled={!dirty || saving || requiredMissing || readOnly}
                                    onClick={handleSave}
                                    className={`text-xs rounded px-3 py-1 border transition ${dirty && !requiredMissing && !readOnly ? 'border-green-600 bg-green-500 text-white hover:bg-green-600' : 'cursor-not-allowed border-green-200 bg-green-50 text-green-500'}`}
                                >
                                    {saving ? 'Speichere...' : 'Speichern'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </li>
    );
}

function EditableField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
    const ref = useRef<HTMLTextAreaElement | null>(null);
    useEffect(() => {
        if (ref.current) {
            const prevScroll = window.scrollY;
            ref.current.style.height = 'auto';
            ref.current.style.height = `${ref.current.scrollHeight}px`;
            if (window.scrollY !== prevScroll) {
                window.scrollTo({ top: prevScroll });
            }
        }
    }, [value]);
    return (
        <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1">{label}</div>
            <textarea
                ref={ref}
                className="w-full rounded border border-gray-300 bg-white p-2 text-sm font-mono resize-none overflow-hidden min-h-[70px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onInput={(e) => {
                    const el = e.currentTarget;
                    const prevScroll = window.scrollY;
                    el.style.height = 'auto';
                    el.style.height = `${el.scrollHeight}px`;
                    if (window.scrollY !== prevScroll) {
                        window.scrollTo({ top: prevScroll });
                    }
                }}
                placeholder={`${label} eingeben...`}
            />
        </div>
    );
}

function sortStoryItems(items: StoryItemWithBranches[]): StoryItemWithBranches[] {
    return [...items]
        .sort((a, b) => {
            const weight = (path?: StoryBranchPath) => {
                if (path === StoryBranchPath.A) return 0;
                if (path === StoryBranchPath.B) return 1;
                return 2;
            };
            const pathDiff = weight(a.branchPath) - weight(b.branchPath);
            if (pathDiff !== 0) return pathDiff;
            const orderA = a.orderNumber ?? 0;
            const orderB = b.orderNumber ?? 0;
            if (orderA === orderB) return a.id - b.id;
            return orderA - orderB;
        })
        .map((item) => ({
            ...item,
            branchChildren: item.branchChildren ? sortStoryItems(item.branchChildren) : [],
        }));
}

function normalizeOrderNumbers(items: StoryItemWithBranches[]): StoryItemWithBranches[] {
    return items.filter((item) => !(item as any)._deleted).map((item, idx) => ({ ...item, orderNumber: idx + 1 }));
}

function cloneStoryItems(items: StoryItemWithBranches[]): StoryItemWithBranches[] {
    return items.map((item) => ({ ...item, branchChildren: item.branchChildren ? cloneStoryItems(item.branchChildren) : [] }));
}

function moveItemBeforeTarget(items: StoryItemWithBranches[], sourceId: number, targetId: number): StoryItemWithBranches[] | null {
    if (sourceId === targetId) return null;
    const next = [...items];
    const fromIndex = next.findIndex((it) => it.id === sourceId);
    const toIndex = next.findIndex((it) => it.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return null;
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
}

function moveItemToEnd(items: StoryItemWithBranches[], sourceId: number): StoryItemWithBranches[] | null {
    const next = [...items];
    const fromIndex = next.findIndex((it) => it.id === sourceId);
    if (fromIndex === -1) return null;
    const [moved] = next.splice(fromIndex, 1);
    next.push(moved);
    return next;
}

function replaceItemInTree(list: StoryItemWithBranches[], updated: StoryItemWithBranches): StoryItemWithBranches[] {
    return list.map((item) => {
        if (item.id === updated.id) {
            return {
                ...item,
                ...updated,
                branchChildren: updated.branchChildren ?? item.branchChildren ?? [],
            };
        }
        if (item.branchChildren && item.branchChildren.length > 0) {
            return { ...item, branchChildren: replaceItemInTree(item.branchChildren, updated) };
        }
        return item;
    });
}

function removeItemFromTree(list: StoryItemWithBranches[], id: number): StoryItemWithBranches[] {
    return list
        .filter((item) => item.id !== id)
        .map((item) => ({
            ...item,
            branchChildren: item.branchChildren ? removeItemFromTree(item.branchChildren, id) : [],
        }));
}

function addChildToTree(list: StoryItemWithBranches[], parentId: number, child: StoryItemWithBranches): StoryItemWithBranches[] {
    return list.map((item) => {
        if (item.id === parentId) {
            const children = item.branchChildren ? [...item.branchChildren, child] : [child];
            return { ...item, branchChildren: sortStoryItems(children) };
        }
        return { ...item, branchChildren: item.branchChildren ? addChildToTree(item.branchChildren, parentId, child) : [] };
    });
}

function findItemInTree(list: StoryItemWithBranches[], id: number): StoryItemWithBranches | null {
    for (const item of list) {
        if (item.id === id) return item;
        const child = item.branchChildren ? findItemInTree(item.branchChildren, id) : null;
        if (child) return child;
    }
    return null;
}

export const dynamic = 'force-dynamic';
