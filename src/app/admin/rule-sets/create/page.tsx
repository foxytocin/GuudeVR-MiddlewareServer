import { redirect } from 'next/navigation';
import { hasStoryEditorRole } from '@/utils/helper';
import MyPrismaClient from '@/utils/prisma-client';
import Link from 'next/link';
import { DEFAULT_RULESET_NAME } from '@/utils/ruleset-default';
import { canCreateOrEditStories, requireSessionUser } from '@/utils/permissions';

const CreateRuleSetPage = async () => {
  const canEdit = await hasStoryEditorRole();
  if (!canEdit) return redirect('/');
  const defaultSet = await MyPrismaClient().ruleSet
    .findUnique({ where: { name: DEFAULT_RULESET_NAME } })
    .catch((): null => null);
  const defaults = defaultSet || { generalRules: '', successRules: '', helpRules: '', errorRules: '' } as any;
  return (
    <div className="w-full flex justify-center">
      <div className="bg-white p-8 mt-2 rounded shadow-md w-full max-w-4xl">
        <h1 className="text-2xl font-semibold mb-6">Neues Regel-Set</h1>
        <form
          className="space-y-4"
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
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input name="name" className="mt-1 block w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Beschreibung (optional)</label>
            <input name="description" className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Allgemeine Regeln</label>
            <textarea name="generalRules" rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono" required defaultValue={defaults.generalRules}></textarea>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Regeln (Success-Fall)</label>
            <textarea name="successRules" rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono" required defaultValue={defaults.successRules}></textarea>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Regeln (Help-Fall)</label>
            <textarea name="helpRules" rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono" required defaultValue={defaults.helpRules}></textarea>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Regeln (Error-Fall)</label>
            <textarea name="errorRules" rows={6} className="mt-1 block w-full border rounded px-3 py-2 font-mono" required defaultValue={defaults.errorRules}></textarea>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">Erstellen</button>
            <Link href="/admin/rule-sets" className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded">Abbrechen</Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRuleSetPage;
