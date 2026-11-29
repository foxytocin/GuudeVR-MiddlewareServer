"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';
import { Modal } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';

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
        const ok = window.confirm('Du hast ungespeicherte Änderungen. Seite wirklich verlassen?');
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
  // Only while there are unsaved changes: pushing a history entry during a save would cancel the redirect.
  useEffect(() => {
    if (allowNav || !isDirty) return;
    try { window.history.pushState({ _block: true }, '', window.location.href); } catch {}
    const onPopState = () => {
      const ok = window.confirm('Du hast ungespeicherte Änderungen. Seite wirklich verlassen?');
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
            setError('Bitte gib einen Namen für das neue Regel-Set ein.');
            toast.error('Name für das neue Regel-Set fehlt');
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
          toast.success('Regel-Set aktualisiert');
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
      toast.success('Regel-Set für alle betroffenen Stories aktualisiert');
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
        setError('Bitte gib einen Namen für das neue Regel-Set ein.');
        toast.error('Name für das neue Regel-Set fehlt');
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
    <div className="space-y-5">
      <div>
        <label className="label">
          Regel-Set
          <select className="input" value={selectedId ?? (ruleSets.length > 0 ? ruleSets[0].id : '')} onChange={(e) => setSelectedId(e.target.value ? Number(e.target.value) : undefined)}>
            {ruleSets.map((rs) => (
              <option key={rs.id} value={rs.id}>
                {rs.name}
              </option>
            ))}
          </select>
        </label>
        <p className="hint">Wähle ein Regel-Set. Änderungen am Standard-Set werden als neue Kopie gespeichert.</p>
      </div>
      <label className="label">
        Allgemeine Regeln
        <textarea value={generalRules} onChange={(e) => setGeneralRules(e.target.value)} rows={8} className="input font-mono text-sm" />
      </label>
      <label className="label">
        Regeln bei Erfolg
        <textarea value={successRules} onChange={(e) => setSuccessRules(e.target.value)} rows={8} className="input font-mono text-sm" />
      </label>
      <label className="label">
        Regeln für Hilfestellungen
        <textarea value={helpRules} onChange={(e) => setHelpRules(e.target.value)} rows={8} className="input font-mono text-sm" />
      </label>
      <label className="label">
        Regeln bei Fehlern
        <textarea value={errorRules} onChange={(e) => setErrorRules(e.target.value)} rows={8} className="input font-mono text-sm" />
      </label>

      {isDirty && selectedRuleSet?.name === DEFAULT_RULESET_NAME && (
        <div>
          <label className="label">
            Name für das neue Regel-Set
            <input value={newRuleSetName} onChange={(e) => setNewRuleSetName(e.target.value)} placeholder="Zum Beispiel: Hotelrezeption" className="input" />
          </label>
          <p className="mt-1 text-xs text-amber-800">Das Standard-Set bleibt unverändert. Es wird ein neues Set erstellt und zugewiesen.</p>
        </div>
      )}

      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <div className="flex justify-end border-t border-slate-100 pt-4">
        <button type="button" onClick={handleSave} disabled={saving} className="btn btn-primary">
          {saving && !confirmAll && <Spinner />}
          Speichern
        </button>
      </div>

      <Modal
        open={!!confirmAll}
        onClose={() => setConfirmAll(null)}
        title="Regel-Set wird mehrfach verwendet"
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setConfirmAll(null)} className="btn btn-secondary mr-auto">
              Abbrechen
            </button>
            <button type="button" onClick={confirmApplyToAll} className="btn btn-secondary" disabled={processingAll}>
              Für alle ändern
            </button>
            <button type="button" onClick={confirmCreateCopy} className="btn btn-primary" disabled={processingAll || !newRuleSetName.trim()}>
              Kopie erstellen
            </button>
          </>
        }
      >
        {confirmAll && (
          <div className="space-y-3">
            <p>Dieses Regel-Set wird in {confirmAll.usageCount} Stories verwendet. Sollen die Änderungen für alle gelten, oder soll nur diese Story eine Kopie erhalten?</p>
            {confirmAll.stories && confirmAll.stories.length > 0 && (
              <ul className="max-h-40 list-inside list-disc overflow-auto text-slate-600">
                {confirmAll.stories.slice(0, 6).map((s) => (
                  <li key={s.id}>
                    {s.title} ({s.token})
                  </li>
                ))}
                {confirmAll.stories.length > 6 && <li>… und weitere</li>}
              </ul>
            )}
            <label className="label">
              Name der Kopie
              <input value={newRuleSetName} onChange={(e) => setNewRuleSetName(e.target.value)} className="input" />
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
