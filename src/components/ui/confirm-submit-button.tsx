'use client';

import { useRef, useState } from 'react';
import { ConfirmDialog } from './dialog';

type Props = {
    label: string;
    title: string;
    message: string;
    className?: string;
    disabled?: boolean;
};

// Submit button for server-action forms that asks before the form is sent.
export default function ConfirmSubmitButton({ label, title, message, className = 'btn btn-danger-quiet btn-sm', disabled }: Props) {
    const [open, setOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);

    return (
        <>
            <button ref={buttonRef} type="button" className={className} disabled={disabled} onClick={() => setOpen(true)}>
                {label}
            </button>
            <ConfirmDialog
                open={open}
                title={title}
                onClose={() => setOpen(false)}
                onConfirm={() => {
                    setOpen(false);
                    buttonRef.current?.form?.requestSubmit();
                }}
            >
                <p>{message}</p>
            </ConfirmDialog>
        </>
    );
}
