'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { Modal } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';

type RuleSetModel = {
    id: number;
    name: string;
    description: string | null;
    generalRules: string;
    successRules: string;
    helpRules: string;
    errorRules: string;
};

type StoryRef = { id: number; title: string; token: string };

type SavePayload = {
    name: string;
    description: string | null;
    generalRules: string;
    successRules: string;
    helpRules: string;
    errorRules: string;
};

type Props = {
    ruleSet: RuleSetModel;
    usedBy: StoryRef[];
    returnTo: string | null;
    isDefault: boolean;
    ruleSets: { id: number; name: string }[];
    returnStory?: { id: number; token: string; ruleSetId: number | null } | null;
};

type ConfirmState = {
    usageCount: number;
    stories: StoryRef[];
};

function normalizeDescription(value: string): string {
    return value.trim();
}

export default function AdminRuleSetEditor({ ruleSet, usedBy, returnTo, isDefault, ruleSets, returnStory }: Props) {
    const router = useRouter();
    const generalRef = useRef<HTMLTextAreaElement | null>(null);
    const successRef = useRef<HTMLTextAreaElement | null>(null);
    const helpRef = useRef<HTMLTextAreaElement | null>(null);
    const errorRef = useRef<HTMLTextAreaElement | null>(null);

    const autoResize = (el: HTMLTextAreaElement | null) => {
        if (!el) return;
        const prevScroll = window.scrollY;
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight}px`;
        if (window.scrollY !== prevScroll) {
            window.scrollTo({ top: prevScroll });
        }
    };

    const [name, setName] = useState(ruleSet.name);
    const [description, setDescription] = useState(ruleSet.description ?? '');
    const [generalRules, setGeneralRules] = useState(ruleSet.generalRules);
    const [successRules, setSuccessRules] = useState(ruleSet.successRules);
    const [helpRules, setHelpRules] = useState(ruleSet.helpRules);
    const [errorRules, setErrorRules] = useState(ruleSet.errorRules);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
    const [pendingPayload, setPendingPayload] = useState<SavePayload | null>(null);
    const [copyName, setCopyName] = useState('');
    const [creatingCopy, setCreatingCopy] = useState(false);
    const [selectedId, setSelectedId] = useState<number>(ruleSet.id);
    const [storyAssignment, setStoryAssignment] = useState(returnStory ?? null);

    const initialPayload = useMemo<SavePayload>(
        () => ({
            name: ruleSet.name,
            description: ruleSet.description ?? null,
            generalRules: ruleSet.generalRules,
            successRules: ruleSet.successRules,
            helpRules: ruleSet.helpRules,
            errorRules: ruleSet.errorRules,
        }),
        [ruleSet],
    );

    function buildPayload(): SavePayload {
        const normalizedDescription = normalizeDescription(description);
        return {
            name: name.trim(),
            description: normalizedDescription.length > 0 ? normalizedDescription : null,
            generalRules,
            successRules,
            helpRules,
            errorRules,
        };
    }

    useEffect(() => {
        setSelectedId(ruleSet.id);
        setName(ruleSet.name);
        setDescription(ruleSet.description ?? '');
        setGeneralRules(ruleSet.generalRules);
        setSuccessRules(ruleSet.successRules);
        setHelpRules(ruleSet.helpRules);
        setErrorRules(ruleSet.errorRules);
        setSaving(false);
        setError(null);
        setConfirmState(null);
        setPendingPayload(null);
        setCopyName('');
        setCreatingCopy(false);
    }, [ruleSet]);

    useEffect(() => {
        autoResize(generalRef.current);
        autoResize(successRef.current);
        autoResize(helpRef.current);
        autoResize(errorRef.current);
    }, [generalRules, successRules, helpRules, errorRules]);

    useEffect(() => {
        setStoryAssignment(returnStory ?? null);
    }, [returnStory]);

    function payloadEquals(a: SavePayload, b: SavePayload): boolean {
        return a.name === b.name && a.description === b.description && a.generalRules === b.generalRules && a.successRules === b.successRules && a.helpRules === b.helpRules && a.errorRules === b.errorRules;
    }

    function navigateBack() {
        const target = returnTo || '/admin/rule-sets';
        router.push(target);
        router.refresh();
    }

    async function updateRuleSet(payload: SavePayload) {
        const res = await fetch(`/api/rule-sets/${ruleSet.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            const msg = typeof json?.error === 'string' ? json.error : 'Speichern fehlgeschlagen';
            throw new Error(msg);
        }
    }

    async function assignStoryRuleSetIfNeeded(targetRuleSetId: number): Promise<boolean> {
        if (!storyAssignment) return false;
        if (storyAssignment.ruleSetId === targetRuleSetId) return false;
        const res = await fetch(`/api/stories/${storyAssignment.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ruleSetId: targetRuleSetId }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            const msg = typeof json?.error === 'string' ? json.error : 'Zuweisung fehlgeschlagen';
            throw new Error(msg);
        }
        setStoryAssignment((prev) => (prev ? { ...prev, ruleSetId: targetRuleSetId } : prev));
        return true;
    }

    async function handleSave() {
        if (saving) return;
        setSaving(true);
        setError(null);
        try {
            if (selectedId && selectedId !== ruleSet.id) {
                const reassigned = await assignStoryRuleSetIfNeeded(selectedId);
                if (!storyAssignment) {
                    toast.success('Regel-Set-Auswahl übernommen');
                } else if (reassigned) {
                    toast.success('Story wurde dem ausgewählten Regel-Set zugeordnet');
                } else {
                    toast.success('Keine Änderung erforderlich');
                }
                navigateBack();
                return;
            }

            const payload = buildPayload();
            if (!payload.name) {
                setError('Name darf nicht leer sein.');
                toast.error('Name darf nicht leer sein.');
                return;
            }
            const hasRuleSetChanges = !payloadEquals(payload, initialPayload);
            let reassigned = false;

            if (!hasRuleSetChanges) {
                reassigned = await assignStoryRuleSetIfNeeded(ruleSet.id);
                if (reassigned) {
                    toast.success('Story wurde dem ausgewählten Regel-Set zugeordnet');
                } else {
                    toast.success('Keine Änderung erforderlich');
                }
                navigateBack();
                return;
            }

            const usageRes = await fetch(`/api/rule-sets/${ruleSet.id}/usage`, { cache: 'no-store' });
            const usageJson = await usageRes.json().catch(() => ({}));
            if (!usageRes.ok) {
                throw new Error(typeof usageJson?.error === 'string' ? usageJson.error : 'Verwendungsprüfung fehlgeschlagen');
            }
            const usageCount = Number.isFinite(Number(usageJson?.count)) ? Number(usageJson.count) : usedBy.length;
            const stories: StoryRef[] = Array.isArray(usageJson?.stories) ? usageJson.stories : usedBy;

            if (usageCount > 1) {
                setPendingPayload(payload);
                setConfirmState({ usageCount, stories });
                if (!copyName.trim()) {
                    setCopyName(`${payload.name} (Kopie)`);
                }
                return;
            }

            await updateRuleSet(payload);
            reassigned = await assignStoryRuleSetIfNeeded(ruleSet.id);
            toast.success(reassigned ? 'Regel-Set gespeichert und Story zugeordnet' : 'Regel-Set gespeichert');
            navigateBack();
        } catch (e: any) {
            const msg = typeof e?.message === 'string' ? e.message : 'Speichern fehlgeschlagen';
            setError(msg);
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    }

    async function handleCreateCopy() {
        if (!pendingPayload) return;
        const newName = copyName.trim();
        if (!newName) {
            setError('Bitte gib einen Namen für das neue Regel-Set ein.');
            toast.error('Name für das neue Regel-Set fehlt');
            return;
        }
        setCreatingCopy(true);
        setError(null);
        try {
            const body: Record<string, any> = {
                name: newName,
                generalRules: pendingPayload.generalRules,
                successRules: pendingPayload.successRules,
                helpRules: pendingPayload.helpRules,
                errorRules: pendingPayload.errorRules,
            };
            if (pendingPayload.description) {
                body.description = pendingPayload.description;
            }
            const res = await fetch('/api/rule-sets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof json?.error === 'string' ? json.error : 'Erstellen fehlgeschlagen');
            }
            const newRuleSetId = Number(json?.id);
            if (!Number.isFinite(newRuleSetId)) {
                throw new Error('Ungültige Antwort beim Erstellen des Regel-Sets');
            }
            const assigned = await assignStoryRuleSetIfNeeded(newRuleSetId);
            toast.success(assigned ? 'Kopie erstellt und Story zugeordnet' : 'Kopie erstellt');
            setConfirmState(null);
            setPendingPayload(null);
            navigateBack();
        } catch (e: any) {
            const msg = 'Die Kopie konnte nicht erstellt werden. Ist der Name schon vergeben?';

            setError(msg);
            toast.error(msg);
        } finally {
            setCreatingCopy(false);
            setSaving(false);
        }
    }

    const closeConfirm = () => {
        setConfirmState(null);
        setPendingPayload(null);
    };

    return (
        <div className="space-y-5">
            {isDefault && <p className="notice border-amber-200 bg-amber-50 text-amber-900">Das ist das Standard-Set. Änderungen wirken auf alle Stories, die es verwenden.</p>}
            <label className="label">
                Anderes Regel-Set öffnen
                <select
                    className="input"
                    value={selectedId}
                    onChange={(e) => {
                        const nextId = Number(e.target.value);
                        if (!Number.isFinite(nextId)) return;
                        setSelectedId(nextId);
                        if (nextId !== ruleSet.id) {
                            const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
                            router.push(`/admin/rule-sets/${nextId}${query}`);
                        }
                    }}
                >
                    {ruleSets.map((entry) => (
                        <option key={entry.id} value={entry.id}>
                            {entry.name}
                        </option>
                    ))}
                </select>
            </label>
            <label className="label">
                Beschreibung (optional)
                <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <label className="label">
                Allgemeine Regeln
                <textarea ref={generalRef} className="input resize-none overflow-hidden font-mono text-sm" rows={3} value={generalRules} onChange={(e) => setGeneralRules(e.target.value)} onInput={(e) => autoResize(e.currentTarget)} required />
            </label>
            <label className="label">
                Regeln bei Erfolg
                <textarea ref={successRef} className="input resize-none overflow-hidden font-mono text-sm" rows={3} value={successRules} onChange={(e) => setSuccessRules(e.target.value)} onInput={(e) => autoResize(e.currentTarget)} required />
            </label>
            <label className="label">
                Regeln für Hilfestellungen
                <textarea ref={helpRef} className="input resize-none overflow-hidden font-mono text-sm" rows={3} value={helpRules} onChange={(e) => setHelpRules(e.target.value)} onInput={(e) => autoResize(e.currentTarget)} required />
            </label>
            <label className="label">
                Regeln bei Fehlern
                <textarea ref={errorRef} className="input resize-none overflow-hidden font-mono text-sm" rows={3} value={errorRules} onChange={(e) => setErrorRules(e.target.value)} onInput={(e) => autoResize(e.currentTarget)} required />
            </label>

            {error && (
                <p className="notice notice-error" role="alert">
                    {error}
                </p>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => navigateBack()} className="btn btn-secondary mr-auto" disabled={saving}>
                    Abbrechen
                </button>
                <button type="button" onClick={handleSave} disabled={saving} className="btn btn-primary">
                    {saving && !confirmState && <Spinner />}
                    Speichern
                </button>
            </div>

            <Modal
                open={!!confirmState}
                onClose={closeConfirm}
                title="Regel-Set wird mehrfach verwendet"
                size="lg"
                footer={
                    <>
                        <button type="button" onClick={closeConfirm} className="btn btn-secondary mr-auto" disabled={creatingCopy}>
                            Abbrechen
                        </button>
                        <button type="button" onClick={handleCreateCopy} className="btn btn-primary" disabled={creatingCopy || !copyName.trim()}>
                            {creatingCopy && <Spinner />}
                            Kopie erstellen
                        </button>
                    </>
                }
            >
                {confirmState && (
                    <div className="space-y-3">
                        <p>Dieses Regel-Set wird in {confirmState.usageCount} Stories verwendet. Speichere deine Änderungen deshalb als neues Set.</p>
                        {confirmState.stories && confirmState.stories.length > 0 && (
                            <ul className="max-h-40 list-inside list-disc overflow-auto text-slate-600">
                                {confirmState.stories.slice(0, 6).map((story) => (
                                    <li key={story.id}>
                                        {story.title} ({story.token})
                                    </li>
                                ))}
                                {confirmState.stories.length > 6 && <li>… und weitere</li>}
                            </ul>
                        )}
                        <label className="label">
                            Name der Kopie
                            <input value={copyName} onChange={(e) => setCopyName(e.target.value)} required className="input" />
                        </label>
                    </div>
                )}
            </Modal>
        </div>
    );
}
