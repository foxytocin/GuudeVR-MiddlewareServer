"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';

type RuleSet = {
  id: number;
  name: string;
  description?: string | null;
  generalRules: string;
  successRules: string;
  helpRules: string;
  errorRules: string;
};

type Props = {
  story: { id: number; ruleSetId?: number; ruleSet: RuleSet | null };
  ruleSets: RuleSet[];
};

export default function StoryRulesEditor({ story, ruleSets }: Props) {
  const router = useRouter();

  const initialSelectedId = story.ruleSetId ?? (ruleSets.length > 0 ? ruleSets[0].id : undefined);
  const [selectedId, setSelectedId] = useState<number | undefined>(initialSelectedId);
  const selectedRuleSet = useMemo(() => ruleSets.find((r) => r.id === selectedId), [ruleSets, selectedId]);

  const [generalRules, setGeneralRules] = useState<string>(selectedRuleSet?.generalRules ?? '');
  const [successRules, setSuccessRules] = useState<string>(selectedRuleSet?.successRules ?? '');
  const [helpRules, setHelpRules] = useState<string>(selectedRuleSet?.helpRules ?? '');
  const [errorRules, setErrorRules] = useState<string>(selectedRuleSet?.errorRules ?? '');
  const [newRuleSetName, setNewRuleSetName] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState<null | { usageCount: number; stories: { id: number; title: string; token: string }[] }>(null);
  const [processingAll, setProcessingAll] = useState(false);
  const [allowNav, setAllowNav] = useState(false);

  const isDirty = useMemo(() => {
    return (
      (selectedRuleSet?.generalRules ?? '') !== generalRules ||
      (selectedRuleSet?.successRules ?? '') !== successRules ||
      (selectedRuleSet?.helpRules ?? '') !== helpRules ||
      (selectedRuleSet?.errorRules ?? '') !== errorRules
    );
  }, [selectedRuleSet, generalRules, successRules, helpRules, errorRules]);

  useEffect(() => {
    setGeneralRules(selectedRuleSet?.generalRules ?? '');
    setSuccessRules(selectedRuleSet?.successRules ?? '');
    setHelpRules(selectedRuleSet?.helpRules ?? '');
    setErrorRules(selectedRuleSet?.errorRules ?? '');
    setNewRuleSetName('');
    setError(null);
  }, [selectedRuleSet?.id]);

  // Keep selectedId in sync if props change after navigation
  useEffect(() => {
    const nextId = story.ruleSetId ?? (ruleSets.length > 0 ? ruleSets[0].id : undefined);
    if (nextId !== selectedId) setSelectedId(nextId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.ruleSetId, ruleSets]);

  // beforeunload guard
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!allowNav && isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty, allowNav]);

  // Intercept internal navigation via links
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (allowNav || !isDirty) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a') as HTMLAnchorElement | null;
      if (anchor && anchor.target !== '_blank' && !anchor.href.startsWith('#')) {
        const ok = window.confirm('Du hast ungespeicherte Aenderungen. Seite wirklich verlassen?');
        if (!ok) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [isDirty, allowNav]);

  // Back button (mouse back) guard
  useEffect(() => {
    try { window.history.pushState({ _block: true }, '', window.location.href); } catch {}
    const onPopState = (e: PopStateEvent) => {
      if (allowNav || !isDirty) return;
      const ok = window.confirm('Du hast ungespeicherte Aenderungen. Seite wirklich verlassen?');
      if (!ok) {
        try { window.history.pushState({ _block: true }, '', window.location.href); } catch {}
      } else {
        setAllowNav(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isDirty, allowNav]);

  async function handleSave() {
    if (!selectedId) return;
    setSaving(true);
    setError(null);
    try {
      const body: any = {};
      if (isDirty) {
        const isDefault = selectedRuleSet?.name === DEFAULT_RULESET_NAME;
        if (isDefault) {
          const name = newRuleSetName.trim();
          if (!name) {
            setError('Bitte gib einen Namen fuer das neue RuleSet ein.');
            toast.error('Name fuer neues RuleSet fehlt');
            setSaving(false);
            return;
          }
          body.newRuleSet = { name, generalRules, successRules, helpRules, errorRules };
        } else {
          // Check if shared
          const usageRes = await fetch(`/api/rule-sets/${selectedId}/usage`, { cache: 'no-store' });
          const usageJson = await usageRes.json();
          const usageCount = Number(usageJson?.count ?? 0);
          const stories = Array.isArray(usageJson?.stories) ? usageJson.stories : [];
          const storyIds = new Set(stories.map((s: any) => s.id));
          const usedByOthers = usageCount > 1 || (usageCount === 1 && !storyIds.has(story.id));
          if (usedByOthers) {
            setConfirmAll({ usageCount, stories });
            return;
          }
          await updateRuleSetInPlace(selectedId, { generalRules, successRules, helpRules, errorRules });
          toast.success('RuleSet aktualisiert');
          setAllowNav(true);
          router.push('/admin/stories/manage');
          return;
        }
      } else {
        if (selectedId !== story.ruleSetId) body.ruleSetId = selectedId;
      }

      if (Object.keys(body).length === 0) {
        setAllowNav(true);
        router.push('/admin/stories/manage');
        return;
      }

      const res = await fetch(`/api/stories/${story.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data?.error === 'string' ? data.error : 'Speichern fehlgeschlagen');
      toast.success('Story-Regeln gespeichert');
      setAllowNav(true);
      router.push('/admin/stories/manage');
    } catch (e: any) {
      setError(e?.message || 'Speichern fehlgeschlagen');
      toast.error(e?.message || 'Speichern fehlgeschlagen');
    } finally {
      setSaving(false);
    }
  }

  async function updateRuleSetInPlace(id: number, data: { generalRules: string; successRules: string; helpRules: string; errorRules: string }) {
    const res = await fetch(`/api/rule-sets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof j?.error === 'string' ? j.error : 'Aktualisierung fehlgeschlagen');
  }

  async function confirmApplyToAll() {
    if (!selectedId) return;
    try {
      setProcessingAll(true);
      await updateRuleSetInPlace(selectedId, { generalRules, successRules, helpRules, errorRules });
      toast.success('RuleSet fuer alle betroffenen Stories aktualisiert');
      setAllowNav(true);
      router.push('/admin/stories/manage');
    } catch (e: any) {
      setError(e?.message || 'Speichern fehlgeschlagen');
      toast.error(e?.message || 'Speichern fehlgeschlagen');
    } finally {
      setProcessingAll(false);
      setConfirmAll(null);
    }
  }

  async function confirmCreateCopy() {
    try {
      if (!selectedId) return;
      const name = newRuleSetName.trim();
      if (!name) {
        setError('Bitte gib einen Namen fuer das neue RuleSet ein.');
        toast.error('Name fuer neues RuleSet fehlt');
        return;
      }
      const resCreate = await fetch('/api/rule-sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, generalRules, successRules, helpRules, errorRules }),
      });
      const created = await resCreate.json();
      if (!resCreate.ok) throw new Error(typeof created?.error === 'string' ? created.error : 'Erstellen fehlgeschlagen');
      const resAssign = await fetch(`/api/stories/${story.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruleSetId: Number(created.id) }),
      });
      const upd = await resAssign.json().catch(() => ({}));
      if (!resAssign.ok) throw new Error(typeof upd?.error === 'string' ? upd.error : 'Zuweisung fehlgeschlagen');
      toast.success('Kopie erstellt und Story zugeordnet');
      setAllowNav(true);
      router.push('/admin/stories/manage');
    } catch (e: any) {
      setError(e?.message || 'Operation fehlgeschlagen');
      toast.error(e?.message || 'Operation fehlgeschlagen');
    } finally {
      setConfirmAll(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">Rule Set</label>
        <select
          className="mt-1 block w-full border rounded px-3 py-2"
          value={selectedId ?? (ruleSets.length > 0 ? ruleSets[0].id : '')}
          onChange={(e) => setSelectedId(e.target.value ? Number(e.target.value) : undefined)}
        >
          {ruleSets.map((rs) => (
            <option key={rs.id} value={rs.id}>
              {rs.name}
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-500 mt-1">Waehl ein Regel-Set. Aenderungen an den Feldern unten erzeugen bei Default automatisch eine Kopie.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Allgemeine Regeln</label>
        <textarea value={generalRules} onChange={(e) => setGeneralRules(e.target.value)} rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono"></textarea>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Regeln (Success-Fall)</label>
        <textarea value={successRules} onChange={(e) => setSuccessRules(e.target.value)} rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono"></textarea>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Regeln (Help-Fall)</label>
        <textarea value={helpRules} onChange={(e) => setHelpRules(e.target.value)} rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono"></textarea>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Regeln (Error-Fall)</label>
        <textarea value={errorRules} onChange={(e) => setErrorRules(e.target.value)} rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono"></textarea>
      </div>

      {isDirty && selectedRuleSet?.name === DEFAULT_RULESET_NAME && (
        <div>
          <label className="block text-sm font-medium text-gray-700">Neuer RuleSet-Name</label>
          <input value={newRuleSetName} onChange={(e) => setNewRuleSetName(e.target.value)} placeholder="z. B. Hotelbewerbung-Regeln v1" className="mt-1 block w-full border rounded px-3 py-2" />
          <p className="text-xs text-amber-700 mt-1">Das Default-Set kann nicht geaendert werden. Es wird ein neues RuleSet erstellt und zugewiesen.</p>
        </div>
      )}

      {error && <div className="text-sm text-red-600">{error}</div>}

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={handleSave} disabled={saving} className={`px-4 py-2 rounded text-white ${saving ? 'bg-blue-400 cursor-wait' : 'bg-blue-600 hover:bg-blue-700'}`}>
          {saving ? 'Speichern...' : 'Speichern'}
        </button>
      </div>

      {confirmAll && (
        <div className="fixed inset-0 z-40 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmAll(null)} />
          <div className="relative z-10 w-full max-w-2xl bg-white rounded shadow-lg p-4">
            <div className="text-lg font-semibold mb-2">RuleSet wird mehrfach verwendet</div>
            <div className="text-sm text-amber-800 font-medium">Dieses RuleSet wird in {confirmAll.usageCount} Stories verwendet.</div>
            {confirmAll.stories && confirmAll.stories.length > 0 && (
              <ul className="mt-2 text-sm text-amber-900 list-disc list-inside max-h-48 overflow-auto pr-2">
                {confirmAll.stories.slice(0, 6).map((s) => (
                  <li key={s.id}>
                    {s.title} ({s.token})
                  </li>
                ))}
                {confirmAll.stories.length > 6 && <li>...und weitere</li>}
              </ul>
            )}
            <div className="mt-3 text-sm text-amber-900">Moechtest du die Aenderungen auf alle diese Stories anwenden oder ein neues RuleSet nur fuer diese Story erstellen?</div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={confirmApplyToAll} className={`px-3 py-2 rounded text-white ${processingAll ? 'bg-amber-400 cursor-wait' : 'bg-amber-600 hover:bg-amber-700'}`} disabled={processingAll}>
                Fuer alle anwenden
              </button>
              <div className="flex-1">
                <input value={newRuleSetName} onChange={(e) => setNewRuleSetName(e.target.value)} placeholder="Neuer RuleSet-Name (fuer Kopie)" className="w-full border rounded px-3 py-2" />
              </div>
              <button type="button" onClick={confirmCreateCopy} className="px-3 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white">
                Kopie erstellen
              </button>
              <button type="button" onClick={() => setConfirmAll(null)} className="px-3 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800">
                Abbrechen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
