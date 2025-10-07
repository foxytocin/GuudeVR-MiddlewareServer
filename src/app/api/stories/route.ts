'use server';

import { NextRequest, NextResponse } from 'next/server';
import MyPrismaClient from '@/utils/prisma-client';

function generateToken(len = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Ungültiger JSON-Body' }, { status: 400 });
  }

  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const subtitle = typeof body?.subtitle === 'string' ? body.subtitle.trim() : '';
  let token = typeof body?.token === 'string' ? body.token.trim().toUpperCase() : '';

  if (!title) {
    return NextResponse.json({ error: 'title ist erforderlich' }, { status: 400 });
  }
  if (!subtitle) {
    return NextResponse.json({ error: 'subtitle ist erforderlich' }, { status: 400 });
  }
  if (!token) token = generateToken(6);

  try {
    const created = await MyPrismaClient().story.create({
      data: { token, title, subtitle },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    // Token-Kollisionen auffangen und einmal neu versuchen
    if (e?.code === 'P2002' && Array.isArray(e?.meta?.target) && e.meta.target.includes('token')) {
      try {
        const created = await MyPrismaClient().story.create({
          data: { token: generateToken(7), title, subtitle },
        });
        return NextResponse.json(created, { status: 201 });
      } catch (e2: any) {
        const msg = typeof e2?.message === 'string' ? e2.message : 'Fehler beim Erstellen';
        return NextResponse.json({ error: msg }, { status: 500 });
      }
    }
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Erstellen';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

