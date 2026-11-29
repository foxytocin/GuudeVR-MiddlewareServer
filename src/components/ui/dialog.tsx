'use client';

import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';

type ModalProps = {
    open: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
    size?: 'sm' | 'lg';
};

// Accessible modal: traps focus, closes with Escape and restores focus afterwards.
export function Modal({ open, onClose, title, children, footer, size = 'sm' }: ModalProps) {
    return (
        <Dialog open={open} onClose={onClose} className="relative z-[1000]">
            <div className="fixed inset-0 bg-slate-900/50" aria-hidden="true" />
            <div className="fixed inset-0 flex items-end justify-center sm:items-center sm:p-6">
                <DialogPanel className={`modal-fade-in flex max-h-[90vh] w-full flex-col rounded-t-xl bg-white shadow-2xl sm:rounded-xl ${size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}>
                    <DialogTitle className="border-b border-slate-100 px-4 py-3 text-lg font-semibold text-slate-900 sm:px-6">{title}</DialogTitle>
                    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 text-sm text-slate-700 sm:px-6">{children}</div>
                    {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 sm:px-6">{footer}</div>}
                </DialogPanel>
            </div>
        </Dialog>
    );
}

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    children: React.ReactNode;
    confirmLabel?: string;
    busy?: boolean;
    onConfirm: () => void;
    onClose: () => void;
};

export function ConfirmDialog({ open, title, children, confirmLabel = 'Löschen', busy = false, onConfirm, onClose }: ConfirmDialogProps) {
    return (
        <Modal
            open={open}
            onClose={() => !busy && onClose()}
            title={title}
            footer={
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
                        Abbrechen
                    </button>
                    <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
                        {busy ? 'Bitte warten…' : confirmLabel}
                    </button>
                </>
            }
        >
            {children}
        </Modal>
    );
}
