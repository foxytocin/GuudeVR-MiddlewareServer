'use client';

import { useEffect, useState } from 'react';
import { isProcessRunnging } from '@/actions/is-process-running';
import runCommand from '@/actions/run-command';
import { useSession } from 'next-auth/react';
import Spinner from '@/ui/spinner';

const TerminalComponent = (props: any) => {
    const production = process.env.NEXT_PUBLIC_PRODUCTION_SERVER === 'true';
    const { data: session, status }: any = useSession();

    const [isAdmin, setIsAdmin] = useState(false);
    const [output, setOutput] = useState('');
    const [loading, setLoading] = useState(true);
    const [running, setRunning] = useState(false);

    const processName = production ? 'fuelsme-server-prod' : 'fuelsme-server-dev';

    const run = async (command: any) => {
        setLoading(true);

        await runCommand(command, processName)
            .then((result) => {
                setOutput(result.stdout || result.stderr);
                setTimeout(async () => {
                    checkProcess(processName);
                }, 2000);
            })
            .catch((error) => {
                setOutput(error.message);
                setLoading(false);
            });
    };

    const checkProcess = async (processName: any) => {
        setLoading(true);

        await isProcessRunnging(processName)
            .then((result) => {
                setRunning(result);
                setOutput(result ? 'Server is running.' : 'Server is not running.');
            })
            .catch((error) => {
                setRunning(false);
                setOutput('Error checking server status.');
            });

        setLoading(false);
    };

    useEffect(() => {
        const isAdmin = session?.user.admin == true || false;
        setIsAdmin(isAdmin);

        setTimeout(() => {
            checkProcess(processName);
        }, 1000);
    }, [session]);

    return (
        <>
            {loading ? (
                <Spinner />
            ) : (
                <>
                    {isAdmin ? (
                        <div className="w-full max-w-3xl mx-auto">
                            <h1 className="mb-6">Dedicated {production ? 'Production' : 'Development'} Server</h1>
                            {/* <p>Dedicated Server Menu</p> */}
                            {loading ? (
                                <div>Loading...</div>
                            ) : (
                                <>
                                    <div>
                                        {running ? (
                                            <button onClick={() => run('stop')} className="bg-red-500 hover:bg-red-700 text-white py-2 px-4 rounded focus:outline-none focus:shadow-outline disabled:bg-red-500">
                                                Stop {production ? 'Production' : 'Development'} Server
                                            </button>
                                        ) : (
                                            <button onClick={() => run('start')} className="mr-2 bg-blue-500 hover:bg-blue-700 text-white py-2 px-4 rounded focus:outline-none focus:shadow-outline disabled:bg-red-500">
                                                Start {production ? 'Production' : 'Development'} Server
                                            </button>
                                        )}
                                    </div>
                                    <p className="mt-6 font-bold">Status</p>
                                    <p>{output}</p>
                                </>
                            )}
                        </div>
                    ) : (
                        <div className="w-full max-w-3xl mx-auto">
                            <h1 className="mb-6">Dedicated Server</h1>
                            <p className="font-light">I'm sorry, but you lack the necessary permissions to make changes in this area.</p>
                            <div className="w-full flex justify-center mt-16">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={0.6} stroke="currentColor" className="w-32 h-32">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M15.182 16.318A4.486 4.486 0 0012.016 15a4.486 4.486 0 00-3.198 1.318M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z"
                                    />
                                </svg>
                            </div>
                        </div>
                    )}
                </>
            )}
        </>
    );
};

export default TerminalComponent;
