import { NextRequest, NextResponse } from 'next/server';
import { createFlashcard, getFlashcards, updateFlashcard, deleteFlashcard, markFlashcardReviewed } from '@/lib/db/service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const collectionId = searchParams.get('collectionId');
    if (!collectionId) {
      return NextResponse.json({ error: 'Collection ID required' }, { status: 400 });
    }
    const cards = await getFlashcards(collectionId);
    return NextResponse.json(cards);
  } catch (error) {
    console.error('Failed to get flashcards:', error);
    return NextResponse.json({ error: 'Failed to get flashcards' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { collectionId, front, back } = body;
    const card = await createFlashcard({ collectionId, front, back });
    return NextResponse.json(card);
  } catch (error) {
    console.error('Failed to create flashcard:', error);
    return NextResponse.json({ error: 'Failed to create flashcard' }, { status: 500 });
  }
}