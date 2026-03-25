'use client';

import { useState } from 'react';

interface Props {
    action: (formData: FormData) => Promise<void>;
    userId: number;
    userName: string;
}

export default function AdminPasswordResetModal({ action, userId, userName }: Props) {
    const [open, setOpen] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
    const canSubmit = newPassword.length > 0 && confirmPassword.length > 0 && !mismatch;

    const handleClose = () => {
        setOpen(false);
        setNewPassword('');
        setConfirmPassword('');
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="rounded bg-yellow-100 px-3 py-1 text-yellow-700 hover:bg-yellow-200 text-sm cursor-pointer"
            >
                Passwort
            </button>

            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
                    onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
                >
                    <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-2xl">
                        <h2 className="text-lg font-semibold text-gray-900 mb-1">Passwort zurücksetzen</h2>
                        <p className="text-sm text-gray-500 mb-5">{userName}</p>
                        <form action={action} onSubmit={handleClose}>
                            <input type="hidden" name="userId" value={userId} />
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Neues Passwort</label>
                                <input
                                    type="password"
                                    name="newPassword"
                                    required
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="p-2 border border-gray-300 rounded w-full"
                                />
                            </div>
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Bestätigung</label>
                                <input
                                    type="password"
                                    name="confirmPassword"
                                    required
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className={`p-2 border rounded w-full ${mismatch ? 'border-red-400' : 'border-gray-300'}`}
                                />
                                {mismatch && (
                                    <p className="mt-1 text-xs text-red-600">Passwörter stimmen nicht überein</p>
                                )}
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="cursor-pointer rounded bg-gray-100 px-4 py-2 text-gray-700 hover:bg-gray-200 text-sm"
                                >
                                    Abbrechen
                                </button>
                                <button
                                    type="submit"
                                    disabled={!canSubmit}
                                    className="cursor-pointer rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    Passwort setzen
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
