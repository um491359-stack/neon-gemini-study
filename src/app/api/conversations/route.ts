import { NextRequest, NextResponse } from 'next/server';
import { getConversations, createConversation } from '@/lib/db/service';

export async function GET() {
  try {
    const conversations = await getConversations(100);
    return NextResponse.json(conversations);
  } catch (error) {
    console.error('Failed to get conversations:', error);
    return NextResponse.json({ error: 'Failed to get conversations' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, model } = body;
    const conversation = await createConversation(title || 'New Conversation', model);
    return NextResponse.json(conversation);
  } catch (error) {
    console.error('Failed to create conversation:', error);
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
  }
}