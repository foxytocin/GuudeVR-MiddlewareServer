import 'server-only';

import { exec } from 'child_process';

export async function isProcessRunnging(processName: string): Promise<any> {
    // For Linux and macOS, use 'ps aux'
    // For Windows, use 'tasklist'
    const command = process.platform === 'win32' ? 'tasklist' : 'ps aux';

    return new Promise((resolve, reject) => {
        exec(command, (error, stdout, stderr) => {
            if (error) reject(error);
            const isRunning = stdout.toLowerCase().includes(processName.toLowerCase());
            resolve(isRunning);
        });
    });
}
