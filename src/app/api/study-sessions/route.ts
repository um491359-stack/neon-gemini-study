import { NextRequest, NextResponse } from 'next/server';
import { getStudySessions, createStudySession } from '@/lib/db/service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const planId = searchParams.get('planId') || undefined;
    const sessions = await getStudySessions(planId);
    return NextResponse.json(sessions);
  } catch (error) {
    console.error('Failed to get study sessions:', error);
    return NextResponse.json({ error: 'Failed to get study sessions' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { planId, subject, durationMinutes, notes } = body;
    const session = await createStudySession({ planId, subject, durationMinutes, notes });
    return NextResponse.json(session);
  } catch (error) {
    console.error('Failed to create study session:', error);
    return NextResponse.json({ error: 'Failed to create study session' }, { status: 500 });
  }
}