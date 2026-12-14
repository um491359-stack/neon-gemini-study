import { NextRequest, NextResponse } from 'next/server';
import { getSetting, setSetting } from '@/lib/db/service';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const value = await getSetting(key);
    return NextResponse.json({ value });
  } catch (error) {
    console.error('Failed to get setting:', error);
    return NextResponse.json({ error: 'Failed to get setting' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const body = await request.json();
    const { value } = body;
    await setSetting(key, value);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to set setting:', error);
    return NextResponse.json({ error: 'Failed to set setting' }, { status: 500 });
  }
}