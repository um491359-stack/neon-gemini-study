import { NextRequest, NextResponse } from 'next/server';
import { getOllamaClient } from '@/lib/ai/ollama';
import { getOllamaBaseUrl } from '@/lib/db/service';

export async function GET() {
  try {
    const baseUrl = await getOllamaBaseUrl();
    const client = getOllamaClient({ baseUrl });
    const models = await client.listModels();
    return NextResponse.json({ models });
  } catch (error) {
    console.error('Failed to list models:', error);
    return NextResponse.json({ error: 'Failed to list models', models: [] }, { status: 500 });
  }
}