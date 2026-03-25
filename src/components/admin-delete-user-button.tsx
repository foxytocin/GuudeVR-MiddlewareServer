'use client';

import { useState } from 'react';

interface Props {
    action: (formData: FormData) => Promise<void>;
    userId: number;
    userName: string;
}

export default function AdminDeleteUserButton({ action, userId, userName }: Props) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="cursor-pointer rounded bg-red-100 px-3 py-1 text-red-700 hover:bg-red-200 text-sm"
            >
                Löschen
            </button>

            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
                    onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
                >
                    <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-2xl">
                        <h2 className="text-lg font-semibold text-gray-900 mb-2">User löschen</h2>
                        <p className="text-sm text-gray-600 mb-6">
                            Soll <span className="font-medium text-gray-900">{userName}</span> wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="cursor-pointer rounded bg-gray-100 px-4 py-2 text-gray-700 hover:bg-gray-200 text-sm"
                            >
                                Abbrechen
                            </button>
                            <form action={action}>
                                <input type="hidden" name="userId" value={userId} />
                                <button
                                    type="submit"
                                    className="cursor-pointer rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600 text-sm"
                                >
                                    Löschen
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
