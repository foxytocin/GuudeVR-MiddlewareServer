'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';

export async function GET(request: NextRequest, { params }: { params: { token: string } }) {
  const tokenRaw = params.token ?? '';
  const token = String(tokenRaw).toUpperCase().trim();

  if (!token) return NextResponse.json({ available: false, reason: 'empty' });

  // Format-Prüfung: exakt 6 Zeichen, A–Z/0–9
  const valid = /^[A-Z0-9]{6}$/.test(token);
  if (!valid) {
    return NextResponse.json({ available: false, reason: 'invalid_format' });
  }

  try {
    const existing = await MyPrismaClient().story.findUnique({ where: { token } });
    return NextResponse.json({ available: !Boolean(existing) });
  } catch (e: any) {
    return NextResponse.json({ available: false, reason: 'error' }, { status: 500 });
  }
}
