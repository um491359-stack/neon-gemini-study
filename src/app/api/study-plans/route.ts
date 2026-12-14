import { NextRequest, NextResponse } from 'next/server';
import { getStudyPlans, createStudyPlan, getStudyPlan, updateStudyPlan, deleteStudyPlan } from '@/lib/db/service';

export async function GET() {
  try {
    const plans = await getStudyPlans();
    return NextResponse.json(plans);
  } catch (error) {
    console.error('Failed to get study plans:', error);
    return NextResponse.json({ error: 'Failed to get study plans' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, subjects, startDate, endDate, dailyGoalMinutes } = body;
    const plan = await createStudyPlan({ name, description, subjects, startDate, endDate, dailyGoalMinutes });
    return NextResponse.json(plan);
  } catch (error) {
    console.error('Failed to create study plan:', error);
    return NextResponse.json({ error: 'Failed to create study plan' }, { status: 500 });
  }
}