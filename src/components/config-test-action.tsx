'use client';

import { useActionState } from 'react';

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

const Spinner = () => {
    return (
        <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>
    );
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
                className="inline-flex cursor-pointer items-center gap-2 rounded bg-gray-700 px-4 py-2 text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {isPending && <Spinner />}
                {isPending ? pendingLabel : label}
            </button>
            {showMessage && <p className={`mt-4 text-sm ${result.state === 'ok' ? 'text-green-700' : 'text-red-700'}`}>{result.message}</p>}
        </>
    );
}
