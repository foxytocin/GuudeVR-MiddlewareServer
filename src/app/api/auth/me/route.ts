export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/utils/auth';

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return NextResponse.json({ authenticated: false }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
    }
    const rawUser = session.user as any;

    return NextResponse.json(
        {
            authenticated: true,
            user: {
                id: Number(rawUser.id),
                name: rawUser.name,
                email: rawUser.email,
                admin: rawUser.admin === true,
                teacher: rawUser.teacher === true,
                forename: rawUser.forename ?? null,
                surename: rawUser.surename ?? null,
            },
        },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
}
