import { redirect } from 'next/navigation';
import { hasStoryEditorRole } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';
import Link from 'next/link';
import PageHeader from '@/components/ui/page-header';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';
import { canCreateOrEditStories, requireSessionUser } from '@/utils/permissions';

export const metadata = { title: 'Neues Regel-Set' };

const CreateRuleSetPage = async () => {
  const canEdit = await hasStoryEditorRole();
  if (!canEdit) return redirect('/');
  const defaultSet = await MyPrismaClient().ruleSet
    .findUnique({ where: { name: DEFAULT_RULESET_NAME } })
    .catch((): null => null);
  const defaults = defaultSet || { generalRules: '', successRules: '', helpRules: '', errorRules: '' } as any;
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <PageHeader title="Neues Regel-Set" description="Die Felder sind mit den Standardregeln vorausgefüllt." back={{ href: '/admin/rule-sets', label: 'Regel-Sets' }} />
        <form
          className="card card-body space-y-4"
          action={async (formData: FormData) => {
            'use server';
            const user = await requireSessionUser();
            if (!canCreateOrEditStories(user)) throw new Error('Keine Berechtigung');
            const name = (formData.get('name') as string)?.trim();
            const description = (formData.get('description') as string) || undefined;
            const generalRules = (formData.get('generalRules') as string) || '';
            const successRules = (formData.get('successRules') as string) || '';
            const helpRules = (formData.get('helpRules') as string) || '';
            const errorRules = (formData.get('errorRules') as string) || '';
            if (!name) return;
            await MyPrismaClient().ruleSet.create({
              data: { name, description, generalRules, successRules, helpRules, errorRules, createdById: user.id },
            });
            redirect('/admin/rule-sets');
          }}
        >
                <label className="label">
                    Name
                    <input name="name" className="input" required />
                </label>
                <label className="label">
                    Beschreibung (optional)
                    <input name="description" className="input" />
                </label>
                <label className="label">
                    Allgemeine Regeln
                    <textarea name="generalRules" rows={8} className="input font-mono text-sm" required defaultValue={defaults.generalRules} />
                </label>
                <label className="label">
                    Regeln bei Erfolg
                    <textarea name="successRules" rows={8} className="input font-mono text-sm" required defaultValue={defaults.successRules} />
                </label>
                <label className="label">
                    Regeln für Hilfestellungen
                    <textarea name="helpRules" rows={8} className="input font-mono text-sm" required defaultValue={defaults.helpRules} />
                </label>
                <label className="label">
                    Regeln bei Fehlern
                    <textarea name="errorRules" rows={8} className="input font-mono text-sm" required defaultValue={defaults.errorRules} />
                </label>
                <div className="flex justify-between border-t border-slate-100 pt-4">
                    <Link href="/admin/rule-sets" className="btn btn-secondary">
                        Abbrechen
                    </Link>
                    <button type="submit" className="btn btn-primary">
                        Regel-Set anlegen
                    </button>
                </div>
        </form>
    </div>
  );
};

export default CreateRuleSetPage;
