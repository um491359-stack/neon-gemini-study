import { NextRequest, NextResponse } from 'next/server';
import { getFlashcardCollections, createFlashcardCollection, getFlashcardCollection, updateFlashcardCollection, deleteFlashcardCollection } from '@/lib/db/service';

export async function GET() {
  try {
    const collections = await getFlashcardCollections();
    return NextResponse.json(collections);
  } catch (error) {
    console.error('Failed to get flashcards:', error);
    return NextResponse.json({ error: 'Failed to get flashcards' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, subject, cards } = body;
    const collection = await createFlashcardCollection({ name, description, subject });

    // Add cards if provided
    if (cards && cards.length > 0) {
      for (const card of cards) {
        await fetch('/api/flashcards/cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ collectionId: collection.id, ...card }),
        });
      }
      // Reload collection with cards
      const updated = await getFlashcardCollection(collection.id);
      return NextResponse.json(updated);
    }

    return NextResponse.json(collection);
  } catch (error) {
    console.error('Failed to create flashcard collection:', error);
    return NextResponse.json({ error: 'Failed to create flashcard collection' }, { status: 500 });
  }
}