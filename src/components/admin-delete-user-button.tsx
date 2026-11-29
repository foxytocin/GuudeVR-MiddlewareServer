'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/dialog';

interface Props {
    action: (formData: FormData) => Promise<void>;
    userId: number;
    userName: string;
}

export default function AdminDeleteUserButton({ action, userId, userName }: Props) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="btn btn-danger-quiet btn-sm" aria-label={`${userName} löschen`}>
                Löschen
            </button>

            <Modal open={open} onClose={() => setOpen(false)} title="Benutzer löschen">
                <p>
                    Soll <strong>{userName}</strong> wirklich gelöscht werden? Das lässt sich nicht rückgängig machen.
                </p>
                <form action={action} className="mt-5 flex justify-end gap-2">
                    <input type="hidden" name="userId" value={userId} />
                    <button type="button" onClick={() => setOpen(false)} className="btn btn-secondary">
                        Abbrechen
                    </button>
                    <button type="submit" className="btn btn-danger">
                        Löschen
                    </button>
                </form>
            </Modal>
        </>
    );
}
