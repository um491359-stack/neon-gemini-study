import { NextRequest, NextResponse } from 'next/server';
import { getNotes, createNote, getNote, updateNote, deleteNote, searchNotes, getNoteSubjects } from '@/lib/db/service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get('subject') || undefined;
    const query = searchParams.get('q') || undefined;
    const subjects = searchParams.get('subjects') === 'true';

    if (subjects) {
      const data = await getNoteSubjects();
      return NextResponse.json(data);
    }

    if (query) {
      const data = await searchNotes(query);
      return NextResponse.json(data);
    }

    const data = await getNotes(subject);
    return NextResponse.json(data);
  } catch (error) {
    console.error('Failed to get notes:', error);
    return NextResponse.json({ error: 'Failed to get notes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content, subject, tags, sourceConversationId } = body;
    const note = await createNote({ title, content, subject, tags, sourceConversationId });
    return NextResponse.json(note);
  } catch (error) {
    console.error('Failed to create note:', error);
    return NextResponse.json({ error: 'Failed to create note' }, { status: 500 });
  }
}