import { NextRequest, NextResponse } from 'next/server';
import { getQuizzes, createQuiz, getQuiz, updateQuiz, deleteQuiz } from '@/lib/db/service';

export async function GET() {
  try {
    const quizzes = await getQuizzes();
    return NextResponse.json(quizzes);
  } catch (error) {
    console.error('Failed to get quizzes:', error);
    return NextResponse.json({ error: 'Failed to get quizzes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, subject, questions, sourceNoteId } = body;
    const quiz = await createQuiz({ title, description, subject, questions, sourceNoteId });
    return NextResponse.json(quiz);
  } catch (error) {
    console.error('Failed to create quiz:', error);
    return NextResponse.json({ error: 'Failed to create quiz' }, { status: 500 });
  }
}