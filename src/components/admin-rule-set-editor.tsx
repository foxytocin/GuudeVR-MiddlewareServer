'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';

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
    const [processingAll, setProcessingAll] = useState(false);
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
        setProcessingAll(false);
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
                    toast.success('RuleSet-Auswahl übernommen');
                } else if (reassigned) {
                    toast.success('Story wurde dem ausgewaehlten RuleSet zugeordnet');
                } else {
                    toast.success('Keine Aenderung erforderlich');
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
                    toast.success('Story wurde dem ausgewaehlten RuleSet zugeordnet');
                } else {
                    toast.success('Keine Aenderung erforderlich');
                }
                navigateBack();
                return;
            }

            const usageRes = await fetch(`/api/rule-sets/${ruleSet.id}/usage`, { cache: 'no-store' });
            const usageJson = await usageRes.json().catch(() => ({}));
            if (!usageRes.ok) {
                throw new Error(typeof usageJson?.error === 'string' ? usageJson.error : 'Verwendungspruefung fehlgeschlagen');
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
            toast.success(reassigned ? 'RuleSet gespeichert und Story zugeordnet' : 'RuleSet gespeichert');
            navigateBack();
        } catch (e: any) {
            const msg = typeof e?.message === 'string' ? e.message : 'Speichern fehlgeschlagen';
            setError(msg);
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    }

    async function handleApplyToAll() {
        if (!pendingPayload) return;
        setProcessingAll(true);
        setError(null);
        try {
            await updateRuleSet(pendingPayload);
            const reassigned = await assignStoryRuleSetIfNeeded(ruleSet.id);
            toast.success(reassigned ? 'RuleSet aktualisiert und Story zugeordnet' : 'RuleSet fuer alle betroffenen Stories aktualisiert');
            setConfirmState(null);
            navigateBack();
        } catch (e: any) {
            const msg = typeof e?.message === 'string' ? e.message : 'Aktualisierung fehlgeschlagen';
            setError(msg);
            toast.error(msg);
        } finally {
            setProcessingAll(false);
            setPendingPayload(null);
            setSaving(false);
        }
    }

    async function handleCreateCopy() {
        if (!pendingPayload) return;
        const newName = copyName.trim();
        if (!newName) {
            setError('Bitte gib einen Namen für das neue RuleSet ein.');
            toast.error('Name für neues RuleSet fehlt');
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
                throw new Error('Ungültige Antwort beim Erstellen des RuleSets');
            }
            const assigned = await assignStoryRuleSetIfNeeded(newRuleSetId);
            toast.success(assigned ? 'Kopie erstellt und Story zugeordnet' : 'Kopie erstellt');
            setConfirmState(null);
            setPendingPayload(null);
            navigateBack();
        } catch (e: any) {
            // const msg = typeof e?.message === 'string' ? e.message : 'Erstellen fehlgeschlagen';
            const msg = 'Ungültiger Name für RuleSet vergeben!';

            setError(msg);
            toast.error(msg);
        } finally {
            setCreatingCopy(false);
            setSaving(false);
        }
    }

    return (
        <div className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">RuleSet auswählen</label>
                <select
                    className="mt-1 block w-full border rounded px-3 py-2"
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
            </div>
            <div>
                <label className="block mt-8 text-sm font-medium text-gray-700">Beschreibung (optional)</label>
                <input className="mt-1 block w-full border rounded px-3 py-2" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
                <label className="block  mt-8 text-sm font-medium text-gray-700">Allgemeine Regeln</label>
                <textarea ref={generalRef} className="mt-1 block w-full border rounded px-3 py-2 font-mono resize-none overflow-hidden" rows={1} value={generalRules} onChange={(e) => setGeneralRules(e.target.value)} onInput={(e) => autoResize(e.currentTarget)} required></textarea>
            </div>
            <div>
                <label className="block  mt-8 text-sm font-medium text-gray-700">Regeln (Success-Fall)</label>
                <textarea ref={successRef} className="mt-1 block w-full border rounded px-3 py-2 font-mono resize-none overflow-hidden" rows={1} value={successRules} onChange={(e) => setSuccessRules(e.target.value)} onInput={(e) => autoResize(e.currentTarget)} required></textarea>
            </div>
            <div>
                <label className="block mt-8 text-sm font-medium text-gray-700">Regeln (Help-Fall)</label>
                <textarea ref={helpRef} className="mt-1 block w-full border rounded px-3 py-2 font-mono resize-none overflow-hidden" rows={1} value={helpRules} onChange={(e) => setHelpRules(e.target.value)} onInput={(e) => autoResize(e.currentTarget)} required></textarea>
            </div>
            <div>
                <label className="block mt-8 text-sm font-medium text-gray-700">Regeln (Error-Fall)</label>
                <textarea ref={errorRef} className="mt-1 block w-full border rounded px-3 py-2 font-mono resize-none overflow-hidden" rows={1} value={errorRules} onChange={(e) => setErrorRules(e.target.value)} onInput={(e) => autoResize(e.currentTarget)} required></textarea>
            </div>

            {error && <div className="text-sm text-red-600">{error}</div>}

            <div className="flex gap-2 pt-2">
                <button type="button" onClick={handleSave} disabled={saving} className={`bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded ${saving ? 'opacity-70 cursor-wait' : ''}`}>
                    {saving ? 'Speichern...' : 'Speichern'}
                </button>
                <button type="button" onClick={() => navigateBack()} className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded" disabled={saving}>
                    Abbrechen
                </button>
            </div>

            {confirmState && (
                <div className="fixed inset-0 z-40 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmState(null)} />
                    <div className="relative z-10 w-full max-w-2xl bg-white rounded shadow-lg p-4">
                        <div className="text-lg font-semibold mb-2">RuleSet wird mehrfach verwendet</div>
                        <div className="text-sm text-amber-800 font-medium">Dieses RuleSet wird in {confirmState.usageCount} Stories verwendet.</div>
                        {confirmState.stories && confirmState.stories.length > 0 && (
                            <ul className="mt-2 text-sm text-amber-900 list-disc list-inside max-h-48 overflow-auto pr-2">
                                {confirmState.stories.slice(0, 6).map((story) => (
                                    <li key={story.id}>
                                        {story.title} ({story.token})
                                    </li>
                                ))}
                                {confirmState.stories.length > 6 && <li>...und weitere</li>}
                            </ul>
                        )}
                        <div className="mt-3 text-sm text-amber-900">Moechtest du die Aenderungen auf alle diese Stories anwenden oder ein neues RuleSet mit den Aenderungen erstellen?</div>
                        <div className="mt-3 flex gap-2">
                            {/* <button type="button" onClick={handleApplyToAll} className={`px-3 py-2 rounded text-white ${processingAll ? 'bg-amber-400 cursor-wait' : 'bg-amber-600 hover:bg-amber-700'}`} disabled={processingAll || creatingCopy}>
                                Für alle anwenden
                            </button> */}
                            <div className="flex-1">
                                {/* <input value={copyName} onChange={(e) => setCopyName(e.target.value)} placeholder="Hier RuleSet Name eingeben" className="w-full border rounded px-3 py-2" /> */}
                                <input onChange={(e) => setCopyName(e.target.value)} required placeholder="Hier RuleSet Name eingeben" className="w-full border rounded px-3 py-2" />
                            </div>
                            <button type="button" onClick={handleCreateCopy} className={`px-3 py-2 rounded text-white ${creatingCopy ? 'bg-blue-400 cursor-wait' : 'bg-blue-600 hover:bg-blue-700'}`} disabled={processingAll || creatingCopy}>
                                Kopie erstellen
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setConfirmState(null);
                                    setPendingPayload(null);
                                }}
                                className="px-3 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800"
                                disabled={processingAll || creatingCopy}
                            >
                                Abbrechen
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isDefault && <p className="text-xs text-amber-700">Hinweis: Aenderungen am Default-Set wirken auf alle verknuepften Stories.</p>}
        </div>
    );
}
