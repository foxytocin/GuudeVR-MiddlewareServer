'use server';

import { increaseAccessTokenUsageByToken } from '@/actions/prisma-accesstoken-handler';
import { NextResponse } from 'next/server';

// from unity
type AccessTokenUsageType = {
    token: string;
    fuelsId: string;
};

export async function POST(request: Request) {
    const data: AccessTokenUsageType = await request.json();

    try {
        const answer = await increaseAccessTokenUsageByToken(data.token);

        if (answer) return NextResponse.json({ status: 'ok', msg: answer });
        return NextResponse.json({ status: 'error', msg: answer });
    } catch (err) {
        return NextResponse.json({ status: 'error', msg: false });
    }
}
