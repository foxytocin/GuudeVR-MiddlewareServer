'use client';

import { use, useEffect, useState, useCallback, useRef } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import type { DragEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Story, StoryBranchPath, StoryItem } from '@prisma/client';
import Link from 'next/link';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';

import toast from 'react-hot-toast';
import { Bars3Icon } from '@heroicons/react/24/outline';
import { ConfirmDialog, Modal } from '@/components/ui/dialog';
import { Skeleton, Spinner } from '@/components/ui/spinner';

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
    const [storyForm, setStoryForm] = useState<{ title: string; subtitle: string; description: string; onboardingRequired: boolean } | null>(null);
    const [storySaving, setStorySaving] = useState(false);
    const [deleteStoryOpen, setDeleteStoryOpen] = useState(false);
    const [storyDeleting, setStoryDeleting] = useState(false);
    const [logoBusy, setLogoBusy] = useState(false);
    const [envBusy, setEnvBusy] = useState(false);
    const [descriptionBusy, setDescriptionBusy] = useState(false);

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
                if (!res.ok) throw new Error('Die Story konnte nicht geladen werden.');
                const data: StoryWithItems = await res.json();
                if (!data?.id) {
                    setStory(null);
                    return;
                }
                const sortedItems = sortStoryItems(data.storyItems || []);
                setStory({ ...data, storyItems: sortedItems });
                document.title = `${data.title.trim()} · GuudeVR`;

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
                setError(e.message || 'Die Story konnte nicht geladen werden.');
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
            setCreateError('Bei einer Verzweigung sind die erwarteten Ergebnisse für Pfad A und B nötig.');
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

    async function handleGenerateStoryImage() {
        if (!story || logoBusy || !canEdit) return;
        if (!String((story as any).description || '').trim()) {
            toast.error('Bitte ergänze zuerst eine Beschreibung.');
            return;
        }
        setLogoBusy(true);
        try {
            const res = await fetch(`/api/stories/${story.id}/generate-image?size=1024x1024&quality=standard&style=vivid`, { method: 'POST' });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}) as any);
                throw new Error(err?.error || 'Generierung fehlgeschlagen');
            }
            setImageReadyTs(Date.now());
            setStory((prev) => (prev ? ({ ...(prev as any), logoImageId: (prev as any).logoImageId ?? 1 } as any) : prev));
            toast.success('Neues Logo wurde erzeugt.');
            router.refresh();
        } catch (e: any) {
            toast.error(e.message || 'Fehler bei der Bildgenerierung');
        } finally {
            setLogoBusy(false);
        }
    }

    async function handleGenerateEnvironment() {
        if (!story || envBusy || !canEdit) return;
        if (!String((story as any).description || '').trim()) {
            toast.error('Bitte ergänze zuerst eine Beschreibung.');
            return;
        }
        setEnvBusy(true);
        try {
            const res = await fetch(`/api/stories/${story.id}/generate-environment`, { method: 'POST' });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}) as any);
                throw new Error(err?.error || 'Generierung fehlgeschlagen');
            }
            setEnvReadyTs(Date.now());
            setHasEnvironment(true);
            toast.success('Neues Umgebungsbild wurde erzeugt.');
            router.refresh();
        } catch (e: any) {
            toast.error(e.message || 'Fehler bei der Umgebungs-Generierung');
        } finally {
            setEnvBusy(false);
        }
    }

    async function handleSuggestStoryDescription() {
        if (!story || descriptionBusy || !canEdit) return;
        setDescriptionBusy(true);
        try {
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
            toast.error(e.message || 'Fehler beim Erstellen der Beschreibung');
        } finally {
            setDescriptionBusy(false);
        }
    }

    async function handleSaveStory() {
        if (!story || !storyForm || storySaving || !canEdit) return;
        setStorySaving(true);
        try {
            const res = await fetch(`/api/stories/${story.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(storyForm),
            });
            if (!res.ok) throw new Error('Speichern fehlgeschlagen');
            const updated = await res.json();
            setStory((prev) => (prev ? { ...prev, ...updated } : prev));
            setStoryForm(null);
            toast.success('Story gespeichert.');
        } catch (e: any) {
            toast.error(e.message || 'Fehler beim Speichern');
        } finally {
            setStorySaving(false);
        }
    }

    async function handleDeleteStory() {
        if (!story || storyDeleting || !canEdit) return;
        setStoryDeleting(true);
        try {
            const res = await fetch(`/api/stories/${story.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Löschen fehlgeschlagen');
            toast.success('Story gelöscht.');
            router.push('/stories');
        } catch (e: any) {
            toast.error(e.message || 'Fehler beim Löschen');
            setStoryDeleting(false);
            setDeleteStoryOpen(false);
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
            if (!created.length) throw new Error('Keine Dialogschritte erzeugt');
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
                throw new Error(err?.error || 'Das Sprachniveau konnte nicht ermittelt werden.');
            }
            const data = await res.json();
            setLanguageData((prev) => ({ ...prev, [itemId]: { level: data.level, reason: data.reason } }));
        } catch (e: any) {
            toast.error(e.message || 'Fehler bei der Sprachniveau-Erkennung');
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
            if (!parent) throw new Error('Übergeordneter Schritt nicht gefunden');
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
            <div className="page space-y-4" role="status">
                <span className="sr-only">Story wird geladen…</span>
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-64" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="page-narrow">
                <div className="notice notice-error flex flex-wrap items-center justify-between gap-3" role="alert">
                    <span>{error}</span>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => void reloadStory()}>
                        Erneut versuchen
                    </button>
                </div>
            </div>
        );
    }

    if (!story) {
        return (
            <div className="page-narrow py-20 text-center">
                <h1 className="page-title">Story nicht gefunden</h1>
                <p className="mt-3 text-slate-600">Zum Token „{storieToken}“ gibt es keine Story.</p>
                <Link href="/stories" className="btn btn-primary mt-6">
                    Alle Stories
                </Link>
            </div>
        );
    }

    const descriptionAvailable = Boolean(String((story as any).description || '').trim());
    const descriptionText = descriptionAvailable ? String((story as any).description || '').trim() : '';
    const hasImage = Boolean((story as any)?.logoImageId || imageReadyTs);
    const noItems = !story.storyItems || story.storyItems.length === 0;
    const dragDisabled = dragInteractionDisabled();
    const dragHint = reorderSaving ? 'Sortierung wird gespeichert…' : dragDisabled ? 'Sortieren ist während der Bearbeitung nicht möglich' : 'Schritte lassen sich mit der Maus sortieren';
    const createRequiredMissing = newItemForm.instructionText.trim() === '' || newItemForm.talkToAssistantExpectedResult.trim() === '' || (newItemForm.isBranchingPoint && (newItemForm.decisionExpectedResultA.trim() === '' || newItemForm.decisionExpectedResultB.trim() === ''));

    return (
        <div className="page text-slate-800">
            <Link href="/stories" className="mb-3 inline-block text-sm text-blue-700">
                ← Alle Stories
            </Link>

            <div className="space-y-8">
                <div className="card card-body">
                    <div className={`grid gap-6 ${hasImage || hasEnvironment ? 'md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]' : ''}`}>
                        {(hasImage || hasEnvironment) && (
                            <div className="order-2 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start gap-3 md:order-1 md:grid-cols-1">
                                {hasImage && <img src={`/api/stories/${story.id}/logo-image?fmt=webp&max=640&q=85${imageReadyTs ? `&t=${imageReadyTs}` : ''}`} alt="Logo der Story" className="aspect-square w-full rounded-lg border border-slate-200 object-cover" />}
                                {hasEnvironment && (
                                    <figure>
                                        <img src={`/api/stories/${story.id}/environment-preview?width=960${envReadyTs ? `&t=${envReadyTs}` : ''}`} alt="Umgebungsbild der Story als Panorama" className="aspect-[2/1] w-full rounded-lg border border-slate-200 object-cover" />
                                        <figcaption className="hint">Umgebung in der VR-Brille</figcaption>
                                    </figure>
                                )}
                            </div>
                        )}
                        <div className="order-1 flex min-w-0 flex-col gap-4 md:order-2">
                            <div>
                                <h1 className="page-title break-words">{story.title}</h1>
                                {story.subtitle && <p className="mt-1 text-slate-600">{story.subtitle}</p>}
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <span className="token">{story.token}</span>
                                    <span className={`badge ${story.onboardingRequired ? 'badge-warning' : ''}`}>{story.onboardingRequired ? 'Onboarding Pflicht' : 'Ohne Onboarding'}</span>
                                    <span className="badge">Regel-Set: {(story as any)?.ruleSet?.name ?? DEFAULT_RULESET_NAME}</span>
                                    {canManageRuleSet && (story as any)?.ruleSet?.id && (
                                        <Link href={`/admin/rule-sets/${(story as any)?.ruleSet?.id}?returnTo=/stories/${storieToken}`} className="text-xs text-blue-700" prefetch={false}>
                                            Regel-Set bearbeiten
                                        </Link>
                                    )}
                                </div>
                            </div>

                            {descriptionAvailable ? (
                                <p className="max-w-prose whitespace-pre-line leading-relaxed text-slate-700">{descriptionText}</p>
                            ) : (
                                <div className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600">
                                    <p>Noch keine Beschreibung. Sie ist die Grundlage für Logo, Umgebungsbild und KI-Dialoge.</p>
                                    {canEdit && (
                                        <button type="button" className="btn btn-primary btn-sm mt-3" onClick={handleSuggestStoryDescription} disabled={descriptionBusy}>
                                            {descriptionBusy && <Spinner />}
                                            {descriptionBusy ? 'Erstelle Vorschlag…' : 'Beschreibung mit KI erstellen'}
                                        </button>
                                    )}
                                </div>
                            )}

                            {canEdit ? (
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        disabled={creating || editingItemId !== null}
                                        onClick={() => setStoryForm({ title: story.title || '', subtitle: story.subtitle || '', description: String((story as any).description || ''), onboardingRequired: !!story.onboardingRequired })}
                                    >
                                        Story bearbeiten
                                    </button>
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleGenerateStoryImage} disabled={!descriptionAvailable || logoBusy}>
                                        {logoBusy && <Spinner />}
                                        {logoBusy ? 'Erzeuge Logo…' : hasImage ? 'Neues Logo mit KI' : 'Logo mit KI erzeugen'}
                                    </button>
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleGenerateEnvironment} disabled={!descriptionAvailable || envBusy}>
                                        {envBusy && <Spinner />}
                                        {envBusy ? 'Erzeuge Umgebung…' : hasEnvironment ? 'Neue Umgebung mit KI' : 'Umgebung mit KI erzeugen'}
                                    </button>
                                    <button type="button" className="btn btn-danger-quiet btn-sm sm:ml-auto" onClick={() => setDeleteStoryOpen(true)}>
                                        Story löschen
                                    </button>
                                </div>
                            ) : (
                                <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">{sessionUser ? 'Nur lesbar: Bearbeiten kannst du nur eigene Stories.' : 'Nur lesbar: Zum Bearbeiten bitte anmelden.'}</p>
                            )}
                            <p className="text-xs text-slate-500">
                                {story.createdAt && <>Erstellt am {new Date(story.createdAt).toLocaleDateString('de-DE')}</>}
                                {story.updatedAt && <> · geändert am {new Date(story.updatedAt).toLocaleDateString('de-DE')}</>}
                            </p>
                        </div>
                    </div>
                </div>

                <Modal
                    open={!!storyForm}
                    onClose={() => !storySaving && setStoryForm(null)}
                    title="Story bearbeiten"
                    size="lg"
                    footer={
                        <>
                            <button type="button" className="btn btn-secondary" onClick={() => setStoryForm(null)} disabled={storySaving}>
                                Abbrechen
                            </button>
                            <button type="button" className="btn btn-primary" onClick={handleSaveStory} disabled={storySaving || !storyForm?.title.trim()}>
                                {storySaving && <Spinner />}
                                {storySaving ? 'Speichere…' : 'Speichern'}
                            </button>
                        </>
                    }
                >
                    {storyForm && (
                        <div className="space-y-4">
                            <label className="label">
                                Titel
                                <input type="text" className="input" value={storyForm.title} onChange={(e) => setStoryForm({ ...storyForm, title: e.target.value })} />
                            </label>
                            <label className="label">
                                Untertitel
                                <input type="text" className="input" value={storyForm.subtitle} onChange={(e) => setStoryForm({ ...storyForm, subtitle: e.target.value })} />
                            </label>
                            <label className="label">
                                Beschreibung
                                <textarea className="input min-h-[180px]" value={storyForm.description} onChange={(e) => setStoryForm({ ...storyForm, description: e.target.value })} />
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={storyForm.onboardingRequired} onChange={(e) => setStoryForm({ ...storyForm, onboardingRequired: e.target.checked })} />
                                Onboarding ist Pflicht
                            </label>
                        </div>
                    )}
                </Modal>

                <ConfirmDialog open={deleteStoryOpen} title="Story löschen" busy={storyDeleting} onClose={() => setDeleteStoryOpen(false)} onConfirm={handleDeleteStory}>
                    <p>
                        Soll die Story <strong>{story.title}</strong> mit allen Dialogschritten wirklich gelöscht werden? Das lässt sich nicht rückgängig machen.
                    </p>
                </ConfirmDialog>

                <section aria-labelledby="steps-title">
                    <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <h2 id="steps-title" className="section-title">
                            Dialogschritte
                        </h2>
                        {canEdit && story.storyItems.length > 1 && <span className={`text-xs ${reorderSaving ? 'text-blue-700' : 'text-slate-500'}`}>{dragHint}</span>}
                    </div>
                    {reorderError && (
                        <p className="notice notice-error mb-3" role="alert">
                            {reorderError}
                        </p>
                    )}
                    {noItems && !canEdit && <p className="card card-body text-sm text-slate-600">Diese Story hat noch keine Dialogschritte.</p>}
                    {noItems && canEdit && (
                        <div className="card card-body mb-4 space-y-3">
                            <div className="text-base font-semibold text-slate-900">Noch keine Dialogschritte</div>
                            <p className="text-xs text-slate-600">Erzeuge automatisch eine komplette Dialogstrecke. Einstieg, Steigerung und Abschluss basieren auf Titel, Untertitel und Beschreibung.</p>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <label className="flex items-center gap-2 text-xs text-slate-600">
                                    Anzahl der Dialogschritte (inkl. Pfade)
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
                                    className="btn btn-primary btn-sm"
                                >
                                    {bulkGenerating && <Spinner />}
                                    {bulkGenerating ? 'Erzeuge Dialog…' : 'Dialog mit KI erzeugen'}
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
                                Hier ablegen, um den Schritt ans Ende zu verschieben
                            </li>
                        )}

                        {/* Neues Item nur, wenn kein Edit aktiv */}
                        {canEdit && !editingItemId && !creating && (
                            <li>
                                <button type="button" onClick={() => setCreating(true)} className="w-full cursor-pointer rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-sm font-medium text-slate-700 transition hover:border-blue-500 hover:text-blue-700">
                                    + Neuen Dialogschritt hinzufügen
                                </button>
                            </li>
                        )}

                        {canEdit && !editingItemId && creating && (
                            <li className="card card-body">
                                <h3 className="mb-3 text-base font-semibold text-slate-900">Neuer Dialogschritt</h3>
                                {createError && <p className="notice notice-error mb-3">{createError}</p>}
                                {kiError && <p className="notice notice-error mb-3">{kiError}</p>}

                                <div className="space-y-4">
                                    <EditableField label="Anweisung *" value={newItemForm.instructionText} onChange={(v) => setNewItemForm((f) => ({ ...f, instructionText: v }))} />
                                    <EditableField label="Erwartetes Ergebnis *" value={newItemForm.talkToAssistantExpectedResult} onChange={(v) => setNewItemForm((f) => ({ ...f, talkToAssistantExpectedResult: v }))} />
                                    <div className="space-y-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3">
                                        <ToggleRow label="Verzweigung (Pfad A/B)" hint="Nach diesem Schritt entscheidet die Antwort, ob es in Pfad A oder Pfad B weitergeht." checked={newItemForm.isBranchingPoint} onChange={(checked) => setNewItemForm((f) => ({ ...f, isBranchingPoint: checked }))} />
                                        {newItemForm.isBranchingPoint && (
                                            <div className="grid gap-3 md:grid-cols-2">
                                                <EditableField label="Erwartetes Ergebnis Pfad A *" value={newItemForm.decisionExpectedResultA} onChange={(v) => setNewItemForm((f) => ({ ...f, decisionExpectedResultA: v }))} />
                                                <EditableField label="Erwartetes Ergebnis Pfad B *" value={newItemForm.decisionExpectedResultB} onChange={(v) => setNewItemForm((f) => ({ ...f, decisionExpectedResultB: v }))} />
                                            </div>
                                        )}
                                    </div>
                                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                        <ToggleRow label="Smalltalk erlauben" hint="Smalltalk der Lernenden wird in diesem Schritt akzeptiert." checked={newItemForm.allowSmalltalk} onChange={(checked) => setNewItemForm((f) => ({ ...f, allowSmalltalk: checked }))} />
                                    </div>
                                    <EditableField label="Erfolgstext" value={newItemForm.successText} onChange={(v) => setNewItemForm((f) => ({ ...f, successText: v }))} />
                                    <EditableField label="Hilfetext" value={newItemForm.helpText} onChange={(v) => setNewItemForm((f) => ({ ...f, helpText: v }))} />
                                    <EditableField label="Fehlertext" value={newItemForm.errorText} onChange={(v) => setNewItemForm((f) => ({ ...f, errorText: v }))} />
                                </div>

                                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                                    <button type="button" className="btn btn-secondary btn-sm mr-auto" disabled={createSaving || kiLoading} onClick={handleGenerateByAI}>
                                        {kiLoading && <Spinner />}
                                        {kiLoading ? 'KI erstellt…' : 'Mit KI vorschlagen'}
                                    </button>
                                    {createRequiredMissing && <span className="text-xs text-slate-500">Felder mit * sind Pflicht.</span>}
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        disabled={createSaving}
                                        onClick={() => {
                                            setNewItemForm(emptyItemForm);
                                            setCreating(false);
                                            setCreateError(null);
                                        }}
                                    >
                                        Abbrechen
                                    </button>
                                    <button type="button" className="btn btn-primary btn-sm" disabled={createSaving || createRequiredMissing} onClick={handleCreateNewItem}>
                                        {createSaving ? 'Speichere…' : 'Speichern'}
                                    </button>
                                </div>
                            </li>
                        )}
                    </ol>
                </section>
            </div>
        </div>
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
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [discardOpen, setDiscardOpen] = useState(false);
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
            setBranchError((prev) => ({ ...prev, [path]: 'Anweisung und erwartetes Ergebnis sind Pflichtfelder.' }));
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

        const instruction = item.instructionText || 'Keine Anweisung hinterlegt.';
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
            setError('Anweisung und erwartetes Ergebnis sind Pflichtfelder.');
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
            setEditingItemId(null);
        } catch (e: any) {
            setError(e.message || 'Fehler');
        } finally {
            setSaving(false);
        }
    }

    function handleDelete() {
        if (readOnly) return;
        setDeleteOpen(true);
    }

    async function performDelete() {
        setError(null);
        setDeleting(true);
        try {
            const res = await fetch(`/api/story-items/${item.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Löschen fehlgeschlagen');
            setDeleteOpen(false);
            if (editing) setEditingItemId(null);
            onItemDeleted(item.id);
            if (reloadStory) void reloadStory({ silent: true });
        } catch (e: any) {
            setDeleteOpen(false);
            toast.error(e.message || 'Löschen fehlgeschlagen');
        } finally {
            setDeleting(false);
        }
    }

    function closeEditor() {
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
        setDiscardOpen(false);
        setEditingItemId(null);
    }

    // Escape, backdrop and "Abbrechen" never throw away changes without asking.
    function requestCloseEditor() {
        if (saving) return;
        if (dirty) setDiscardOpen(true);
        else closeEditor();
    }

    if ((item as any)._deleted) {
        return null;
    }

    const draggingClasses = dragProps?.isDragging ? 'border-blue-400 opacity-60 ring-2 ring-blue-200' : dragProps?.isDragOver ? 'border-blue-300 ring-2 ring-blue-300' : '';
    const stepName = isBranchItem ? `Schritt ${index} in Pfad ${branchLabel}` : `Schritt ${index}`;
    const actionsDisabled = anotherEditing || creating;
    const statusText = testStatus === 'playing' ? 'Spielt Anweisung ab…' : testStatus === 'listening' ? 'Hört zu' : testStatus === 'evaluating' ? 'Bewertet…' : testStatus === 'success' ? 'Erfolgreich' : 'Bereit';

    return (
        <li
            className={`card relative min-w-0 p-3 sm:p-4 ${isBranchItem ? 'border-l-4 border-l-amber-300' : ''} ${editing ? 'ring-2 ring-blue-400' : ''} ${draggingClasses}`}
            draggable={dragProps?.draggable ?? false}
            onDragStart={dragProps?.onDragStart}
            onDragEnter={dragProps?.onDragEnter}
            onDragOver={dragProps?.onDragOver}
            onDrop={dragProps?.onDrop}
            onDragEnd={dragProps?.onDragEnd}
        >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    {dragProps?.draggable && (
                        <span className="cursor-grab select-none text-slate-400 active:cursor-grabbing" title="Zum Sortieren ziehen">
                            <Bars3Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                    )}
                    <span className="text-sm font-semibold text-slate-900">Schritt {index}</span>
                    {item.isBranchingPoint && <span className="badge bg-indigo-100 text-indigo-800">Entscheidung</span>}
                    {(item as any).allowSmalltalk && <span className="badge badge-success">Smalltalk erlaubt</span>}
                    {languageData[item.id]?.level && (
                        <span className="badge badge-success" title={languageData[item.id]?.reason || ''}>
                            Niveau {languageData[item.id].level}
                        </span>
                    )}
                </div>

                {!readOnly && (
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" className="btn btn-primary btn-sm" disabled={testBusy} onClick={() => void startTestFlow()} aria-label={`${stepName} testen`}>
                            {testBusy ? 'Startet…' : 'Testen'}
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" disabled={actionsDisabled} onClick={() => setEditingItemId(item.id)} aria-label={`${stepName} bearbeiten`}>
                            Bearbeiten
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onDetectLanguageLevel(item.id)} disabled={detectingLevel[item.id]} aria-label={`Sprachniveau von ${stepName} prüfen`}>
                            {detectingLevel[item.id] && <Spinner />}
                            {detectingLevel[item.id] ? 'Analysiere…' : 'Sprachniveau'}
                        </button>
                        {isBranchItem && (
                            <button type="button" className="btn btn-danger-quiet btn-sm" disabled={actionsDisabled} onClick={handleDelete} aria-label={`${stepName} löschen`}>
                                Löschen
                            </button>
                        )}
                    </div>
                )}
            </div>

            {error && !editing && <p className="notice notice-error mb-3">{error}</p>}

            <div className="space-y-2">
                <TextBlock label="Anweisung" text={item.instructionText} empty="Keine Anweisung angegeben." />

                {!item.isBranchingPoint && <TextBlock label="Erwartetes Ergebnis" text={item.talkToAssistantExpectedResult} empty="Kein erwartetes Ergebnis angegeben." className="border-amber-200 bg-amber-50" />}

                {item.isBranchingPoint && (
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        <TextBlock label="Erwartet für Pfad A" text={item.decisionExpectedResultA} empty="Noch nicht gesetzt." className="border-indigo-200 bg-indigo-50" />
                        <TextBlock label="Erwartet für Pfad B" text={item.decisionExpectedResultB} empty="Noch nicht gesetzt." className="border-indigo-200 bg-indigo-50" />
                    </div>
                )}
            </div>

            {hasFeedback && (
                <div className="mt-3">
                    <button type="button" className="cursor-pointer text-sm font-medium text-blue-700 hover:underline" aria-expanded={showFeedback} aria-controls={`feedback-${item.id}`} onClick={() => setShowFeedback((v) => !v)}>
                        {showFeedback ? 'Rückmeldungen ausblenden' : 'Rückmeldungen anzeigen'}
                    </button>
                    {showFeedback && (
                        <dl id={`feedback-${item.id}`} className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                            {[
                                ['Bei Erfolg', item.successText, 'text-emerald-800'],
                                ['Als Hilfe', item.helpText, 'text-blue-800'],
                                ['Bei Fehler', item.errorText, 'text-red-800'],
                            ].map(([label, text, color]) =>
                                text ? (
                                    <div key={label}>
                                        <dt className={`font-medium ${color}`}>{label}</dt>
                                        <dd className="whitespace-pre-line text-slate-900">{text}</dd>
                                    </div>
                                ) : null,
                            )}
                        </dl>
                    )}
                </div>
            )}

            {item.isBranchingPoint && (
                <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {(['A', 'B'] as BranchPath[]).map((path) => {
                        const list = branchItemsByPath[path] || [];
                        const formIncomplete = branchForms[path].instructionText.trim() === '' || branchForms[path].talkToAssistantExpectedResult.trim() === '';
                        return (
                            <div key={path} className="min-w-0 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-2 sm:p-3">
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-900">Pfad {path}</h3>
                                    <p className="text-xs text-slate-500">Danach geht es mit dem nächsten Hauptschritt weiter.</p>
                                </div>
                                {list.length > 0 ? (
                                    <ol className="list-none space-y-2">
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
                                    <p className="text-sm italic text-slate-500">Noch keine Schritte auf diesem Pfad.</p>
                                )}
                                {onCreateBranchItem && !readOnly && (
                                    <div className="space-y-2">
                                        {branchError[path] && <p className="text-xs text-red-700">{branchError[path]}</p>}
                                        {branchFormVisible[path] ? (
                                            <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
                                                {branchKiError[path] && <p className="text-xs text-red-700">{branchKiError[path]}</p>}
                                                <label className="label">
                                                    Anweisung *
                                                    <textarea
                                                        ref={(el) => {
                                                            branchFormRefs.current[path].instruction = el;
                                                        }}
                                                        className="input min-h-[60px] resize-none overflow-hidden text-sm"
                                                        value={branchForms[path].instructionText}
                                                        onChange={(e) => setBranchForms((prev) => ({ ...prev, [path]: { ...prev[path], instructionText: e.target.value } }))}
                                                        onInput={(e) => autoResize(e.currentTarget)}
                                                    />
                                                </label>
                                                <label className="label">
                                                    Erwartetes Ergebnis *
                                                    <textarea
                                                        ref={(el) => {
                                                            branchFormRefs.current[path].expected = el;
                                                        }}
                                                        className="input min-h-[60px] resize-none overflow-hidden text-sm"
                                                        value={branchForms[path].talkToAssistantExpectedResult}
                                                        onChange={(e) => setBranchForms((prev) => ({ ...prev, [path]: { ...prev[path], talkToAssistantExpectedResult: e.target.value } }))}
                                                        onInput={(e) => autoResize(e.currentTarget)}
                                                    />
                                                </label>
                                                <div className="flex flex-wrap gap-2">
                                                    <button type="button" className="btn btn-secondary btn-sm mr-auto" disabled={branchKiLoading[path] || branchSaving[path]} onClick={() => void handleGenerateBranchSuggestion(path)}>
                                                        {branchKiLoading[path] && <Spinner />}
                                                        {branchKiLoading[path] ? 'KI erstellt…' : 'Mit KI vorschlagen'}
                                                    </button>
                                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setBranchFormVisible((prev) => ({ ...prev, [path]: false }))}>
                                                        Abbrechen
                                                    </button>
                                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void createBranchItem(path)} disabled={branchSaving[path] || anotherEditing || formIncomplete}>
                                                        {branchSaving[path] ? 'Speichere…' : 'Speichern'}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <button type="button" onClick={() => setBranchFormVisible((prev) => ({ ...prev, [path]: true }))} className="w-full cursor-pointer rounded-lg border-2 border-dashed border-slate-300 bg-white px-3 py-3 text-sm font-medium text-slate-700 transition hover:border-blue-500 hover:text-blue-700">
                                                + Schritt für Pfad {path} hinzufügen
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <Modal
                open={testModalOpen}
                onClose={closeTestModal}
                title={`${stepName} testen`}
                size="lg"
                footer={
                    <>
                        <span className={`badge mr-auto ${testStatus === 'success' ? 'badge-success' : ''}`} aria-live="polite">
                            {statusText}
                        </span>
                        <button type="button" onClick={closeTestModal} className="btn btn-secondary">
                            Schließen
                        </button>
                    </>
                }
            >
                <div className="space-y-3">
                    <TextBlock label="Anweisung" text={item.instructionText} empty="Keine Anweisung angegeben." />
                    {!item.isBranchingPoint && item.talkToAssistantExpectedResult && (
                        <p className="text-xs text-slate-500">
                            Erwartetes Ergebnis: <span className="font-medium text-slate-700">{item.talkToAssistantExpectedResult}</span>
                        </p>
                    )}

                    {!speechInputAvailable && <p className="notice notice-error">Dieser Browser unterstützt keine Sprachaufnahme.</p>}

                    <button
                        type="button"
                        onClick={() => void toggleRecording()}
                        disabled={testStatus === 'playing' || testStatus === 'evaluating' || testStatus === 'success' || !speechInputAvailable}
                        className={`btn w-full sm:w-auto ${recordingActive ? 'btn-danger animate-pulse' : 'btn-primary'}`}
                    >
                        {recordingActive ? 'Aufnahme stoppen' : testStatus === 'success' ? 'Test abgeschlossen' : 'Antwort aufnehmen'}
                    </button>
                    <p className="text-xs text-slate-600">
                        {testStatus === 'playing'
                            ? 'Die Anweisung wird abgespielt…'
                            : testStatus === 'evaluating'
                              ? 'Transkription und Bewertung laufen…'
                              : recordingActive
                                ? 'Sprich jetzt und klicke erneut zum Stoppen.'
                                : 'Nach dem Anhören antworten.'}
                    </p>
                    <div className="min-h-[64px] rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <div className="mb-1 text-xs font-medium text-slate-500">Live-Transkript</div>
                        <p className="whitespace-pre-line text-sm text-slate-900">{liveTranscript || 'Noch nichts erkannt…'}</p>
                    </div>

                    {testReply && (
                        <div className={`rounded-lg border p-3 ${evalStatus === 'success' ? 'border-emerald-200 bg-emerald-50' : evalStatus === 'error' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`} aria-live="polite">
                            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-medium text-slate-600">Antwort der KI</span>
                                {testPath && <span className="badge bg-white">Weiter in Pfad {testPath}</span>}
                            </div>
                            <p className="whitespace-pre-line text-sm text-slate-900">{testReply}</p>
                        </div>
                    )}
                    {testError && <p className="notice notice-error">{testError}</p>}
                </div>
            </Modal>

            <Modal
                open={editing}
                onClose={requestCloseEditor}
                title={`${stepName} bearbeiten`}
                size="lg"
                footer={
                    <>
                        {!isBranchItem && (
                            <button type="button" className="btn btn-danger-quiet mr-auto" disabled={deleting || saving} onClick={handleDelete}>
                                Löschen
                            </button>
                        )}
                        <button type="button" className="btn btn-secondary" disabled={saving} onClick={requestCloseEditor}>
                            Abbrechen
                        </button>
                        <button type="button" className="btn btn-primary" disabled={!dirty || saving || requiredMissing || readOnly} onClick={handleSave}>
                            {saving && <Spinner />}
                            {saving ? 'Speichere…' : 'Speichern'}
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    {error && <p className="notice notice-error">{error}</p>}
                    {requiredMissing && <p className="text-xs text-red-700">{form.isBranchingPoint ? 'Anweisung sowie die erwarteten Ergebnisse für Pfad A und B sind Pflicht.' : 'Anweisung und erwartetes Ergebnis sind Pflicht.'}</p>}

                    <EditableField label="Anweisung *" value={form.instructionText} onChange={(v) => setForm((f) => ({ ...f, instructionText: v }))} />
                    {!form.isBranchingPoint && <EditableField label="Erwartetes Ergebnis *" value={form.talkToAssistantExpectedResult} onChange={(v) => setForm((f) => ({ ...f, talkToAssistantExpectedResult: v }))} />}

                    {variant === 'main' && (
                        <div className="space-y-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3">
                            <ToggleRow label="Verzweigung (Pfad A/B)" hint="Nach diesem Schritt entscheidet die Antwort, ob es in Pfad A oder Pfad B weitergeht." checked={form.isBranchingPoint} onChange={(checked) => setForm((f) => ({ ...f, isBranchingPoint: checked }))} />
                            {form.isBranchingPoint && (
                                <div className="grid gap-3 md:grid-cols-2">
                                    <EditableField label="Erwartetes Ergebnis Pfad A *" value={form.decisionExpectedResultA} onChange={(v) => setForm((f) => ({ ...f, decisionExpectedResultA: v }))} />
                                    <EditableField label="Erwartetes Ergebnis Pfad B *" value={form.decisionExpectedResultB} onChange={(v) => setForm((f) => ({ ...f, decisionExpectedResultB: v }))} />
                                </div>
                            )}
                        </div>
                    )}
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <ToggleRow label="Smalltalk erlauben" hint="Smalltalk der Lernenden wird in diesem Schritt akzeptiert." checked={form.allowSmalltalk} onChange={(checked) => setForm((f) => ({ ...f, allowSmalltalk: checked }))} />
                    </div>

                    {!form.isBranchingPoint && (
                        <>
                            <EditableField label="Erfolgstext" value={form.successText} onChange={(v) => setForm((f) => ({ ...f, successText: v }))} />
                            <EditableField label="Hilfetext" value={form.helpText} onChange={(v) => setForm((f) => ({ ...f, helpText: v }))} />
                            <EditableField label="Fehlertext" value={form.errorText} onChange={(v) => setForm((f) => ({ ...f, errorText: v }))} />
                        </>
                    )}

                    {form.isBranchingPoint && (
                        <div className="grid gap-3 md:grid-cols-2">
                            {(['A', 'B'] as BranchPath[]).map((path) => (
                                <fieldset key={path} className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                    <legend className="px-1 text-sm font-semibold text-amber-900">Rückmeldungen Pfad {path}</legend>
                                    <EditableField label="Erfolgstext" value={branchFeedback[path].successText} onChange={(v) => setBranchFeedback((prev) => ({ ...prev, [path]: { ...prev[path], successText: v } }))} />
                                    <EditableField label="Hilfetext" value={branchFeedback[path].helpText} onChange={(v) => setBranchFeedback((prev) => ({ ...prev, [path]: { ...prev[path], helpText: v } }))} />
                                    <EditableField label="Fehlertext" value={branchFeedback[path].errorText} onChange={(v) => setBranchFeedback((prev) => ({ ...prev, [path]: { ...prev[path], errorText: v } }))} />
                                </fieldset>
                            ))}
                        </div>
                    )}

                    {dirty && <p className="text-xs text-amber-700">Änderungen noch nicht gespeichert.</p>}
                </div>
            </Modal>

            <ConfirmDialog open={deleteOpen} title="Dialogschritt löschen" busy={deleting} onClose={() => setDeleteOpen(false)} onConfirm={performDelete}>
                <p>
                    Soll {stepName} wirklich gelöscht werden?{item.isBranchingPoint ? ' Die Schritte in Pfad A und B hängen daran.' : ''} Das lässt sich nicht rückgängig machen.
                </p>
            </ConfirmDialog>

            <ConfirmDialog open={discardOpen} title="Änderungen verwerfen?" confirmLabel="Verwerfen" onClose={() => setDiscardOpen(false)} onConfirm={closeEditor}>
                <p>Deine Änderungen an diesem Schritt sind noch nicht gespeichert.</p>
            </ConfirmDialog>
        </li>
    );
}

function TextBlock({ label, text, empty, className = 'border-slate-200 bg-slate-50' }: { label: string; text?: string | null; empty: string; className?: string }) {
    return (
        <div className={`min-w-0 rounded-lg border p-3 ${className}`}>
            <div className="mb-1 text-xs font-medium text-slate-500">{label}</div>
            {text ? <p className="whitespace-pre-line break-words text-sm text-slate-900">{text}</p> : <p className="text-sm text-slate-500">{empty}</p>}
        </div>
    );
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (checked: boolean) => void }) {
    return (
        <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            <span>
                <span className="block text-sm font-medium text-slate-900">{label}</span>
                <span className="block text-xs text-slate-600">{hint}</span>
            </span>
        </label>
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
        <label className="label">
            {label}
            <textarea
                ref={ref}
                className="input min-h-[70px] resize-none overflow-hidden text-sm font-normal"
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
            />
        </label>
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
