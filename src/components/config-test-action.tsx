'use client';

import { useActionState } from 'react';
import { Spinner } from '@/components/ui/spinner';

type ConfigTestResult = {
    state: string;
    message: string;
};

type Props = {
    action: (previousState: ConfigTestResult, formData: FormData) => ConfigTestResult | Promise<ConfigTestResult>;
    label: string;
    pendingLabel: string;
    initialMessage?: string;
    initialState?: string;
};

export default function ConfigTestAction(props: Props) {
    const { action, label, pendingLabel, initialMessage = '', initialState = '' } = props;
    const [result, runTest, isPending] = useActionState(action, {
        state: initialState,
        message: initialMessage,
    });

    const showMessage = !!result.message && !isPending;

    return (
        <>
            <button
                formAction={runTest}
                type="submit"
                disabled={isPending}
                className="btn btn-secondary"
            >
                {isPending && <Spinner />}
                {isPending ? pendingLabel : label}
            </button>
            {showMessage && (
                <p className={`notice w-full ${result.state === 'ok' ? 'notice-success' : 'notice-error'}`} role="status">
                    {result.message}
                </p>
            )}
        </>
    );
}
