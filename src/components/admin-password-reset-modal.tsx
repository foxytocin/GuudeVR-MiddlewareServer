'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/dialog';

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
            <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary btn-sm" aria-label={`Passwort von ${userName} zurücksetzen`}>
                Passwort
            </button>

            <Modal open={open} onClose={handleClose} title="Passwort zurücksetzen">
                <p className="mb-4 text-slate-500">{userName}</p>
                <form action={action} onSubmit={handleClose} className="space-y-4">
                    <input type="hidden" name="userId" value={userId} />
                    <label className="label">
                        Neues Passwort
                        <input type="password" name="newPassword" autoComplete="new-password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input" />
                    </label>
                    <label className="label">
                        Neues Passwort wiederholen
                        <input type="password" name="confirmPassword" autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={`input ${mismatch ? 'border-red-500' : ''}`} aria-invalid={mismatch} />
                    </label>
                    {mismatch && <p className="text-xs text-red-700">Die Passwörter stimmen nicht überein.</p>}
                    <div className="flex justify-end gap-2 pt-1">
                        <button type="button" onClick={handleClose} className="btn btn-secondary">
                            Abbrechen
                        </button>
                        <button type="submit" disabled={!canSubmit} className="btn btn-primary">
                            Passwort setzen
                        </button>
                    </div>
                </form>
            </Modal>
        </>
    );
}
