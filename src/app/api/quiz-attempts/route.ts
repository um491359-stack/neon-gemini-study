import { NextRequest, NextResponse } from 'next/server';
import { getQuizAttempts, createQuizAttempt } from '@/lib/db/service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const quizId = searchParams.get('quizId');
    if (!quizId) {
      return NextResponse.json({ error: 'Quiz ID required' }, { status: 400 });
    }
    const attempts = await getQuizAttempts(quizId);
    return NextResponse.json(attempts);
  } catch (error) {
    console.error('Failed to get quiz attempts:', error);
    return NextResponse.json({ error: 'Failed to get quiz attempts' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { quizId, answers, score, totalQuestions, correctAnswers } = body;
    const attempt = await createQuizAttempt({ quizId, answers, score, totalQuestions, correctAnswers });
    return NextResponse.json(attempt);
  } catch (error) {
    console.error('Failed to create quiz attempt:', error);
    return NextResponse.json({ error: 'Failed to create quiz attempt' }, { status: 500 });
  }
}