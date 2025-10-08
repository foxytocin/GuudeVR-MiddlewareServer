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
  const onboardingRequired = typeof body?.onboardingRequired === 'boolean' ? body.onboardingRequired : false;
  let token = typeof body?.token === 'string' ? body.token.trim().toUpperCase() : '';

  if (!title) {
    return NextResponse.json({ error: 'title ist erforderlich' }, { status: 400 });
  }
  if (!subtitle) {
    return NextResponse.json({ error: 'subtitle ist erforderlich' }, { status: 400 });
  }
  if (!token) token = generateToken(6);
  // Validierung: genau 6 Zeichen, A–Z/0–9
  const tokenValid = /^[A-Z0-9]{6}$/.test(token);
  if (!tokenValid) {
    return NextResponse.json({ error: 'Token muss genau 6 Zeichen (A–Z/0–9) haben' }, { status: 400 });
  }

  try {
    const created = await MyPrismaClient().story.create({
      data: { token, title, subtitle, onboardingRequired },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    // Bei benutzerdefiniertem Token 409 zurückgeben, damit UI sinnvoll reagieren kann
    if (e?.code === 'P2002' && Array.isArray(e?.meta?.target) && e.meta.target.includes('token')) {
      if (typeof body?.token === 'string' && body.token.trim()) {
        return NextResponse.json({ error: 'Token bereits vergeben' }, { status: 409 });
      }
      // Wenn Auto-Token kollidiert, mehrfach mit 6 Zeichen probieren
      for (let i = 0; i < 5; i++) {
        try {
          const created = await MyPrismaClient().story.create({
            data: { token: generateToken(6), title, subtitle, onboardingRequired },
          });
          return NextResponse.json(created, { status: 201 });
        } catch (e2: any) {
          if (!(e2?.code === 'P2002' && Array.isArray(e2?.meta?.target) && e2.meta.target.includes('token'))) {
            const msg = typeof e2?.message === 'string' ? e2.message : 'Fehler beim Erstellen';
            return NextResponse.json({ error: msg }, { status: 500 });
          }
        }
      }
      return NextResponse.json({ error: 'Konnte kein eindeutiges Token erzeugen' }, { status: 500 });
    }
    const msg = typeof e?.message === 'string' ? e.message : 'Fehler beim Erstellen';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
