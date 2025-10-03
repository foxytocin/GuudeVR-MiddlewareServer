'use server';

import { exec } from 'child_process';
import path from 'path';

export default async function runCommand(command: string, processName: string): Promise<any> {
    const serverDir = path.join(process.cwd(), processName);

    return new Promise((resolve, reject) => {
        if (command == 'start') {
            exec(`cd ${serverDir} && ./${processName}.x86_64`, (error, stdout, stderr) => {
                if (error) reject(error);
                resolve({ stdout, stderr });
            });
        } else if (command == 'stop') {
            exec(`cd ${serverDir} && sudo pkill -f ${processName}`, (error, stdout, stderr) => {
                if (error) reject(error);
                resolve({ stdout, stderr });
            });
        } else {
            exec(command, (error, stdout, stderr) => {
                if (error) reject(error);
                resolve({ stdout, stderr });
            });
        }
    });
}
