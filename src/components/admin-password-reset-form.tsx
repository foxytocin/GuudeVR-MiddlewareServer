'use client';

import { useState } from 'react';

interface Props {
    action: (formData: FormData) => Promise<void>;
    userId: number;
}

export default function AdminPasswordResetForm({ action, userId }: Props) {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
    const canSubmit = newPassword.length > 0 && confirmPassword.length > 0 && !mismatch;

    return (
        <form action={action} className="flex items-end gap-4 flex-wrap">
            <input type="hidden" name="userId" value={userId} />
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Neues Passwort</label>
                <input
                    type="password"
                    name="newPassword"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="p-2 border border-gray-300 rounded w-48"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bestätigung</label>
                <input
                    type="password"
                    name="confirmPassword"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`p-2 border rounded w-48 ${mismatch ? 'border-red-400' : 'border-gray-300'}`}
                />
                {mismatch && (
                    <p className="mt-1 text-xs text-red-600">Passwörter stimmen nicht überein</p>
                )}
            </div>
            <button
                type="submit"
                disabled={!canSubmit}
                className="cursor-pointer rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
                Passwort setzen
            </button>
        </form>
    );
}
