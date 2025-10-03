'use client';

import { SessionProvider } from 'next-auth/react';
import TerminalComponent from '@/components/terminal.component';

const Terminal = (props: any) => {
    return (
        <SessionProvider>
            <TerminalComponent />
        </SessionProvider>
    );
};

export default Terminal;
