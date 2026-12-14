'use client';

import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  MessageSquare,
  FileText,
  BookOpen,
  SquareLibrary,
  HelpCircle,
  SquareLibrary as FlashcardsIcon,
  Target,
  Mic2,
  Sparkles,
  Plus,
  Clock,
  TrendingUp,
  Brain,
  Trophy,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const features = [
  {
    href: '/chat',
    label: 'AI Chat',
    description: 'Conversational AI tutor with streaming responses',
    icon: MessageSquare,
    color: 'from-neon-purple to-neon-indigo',
    iconColor: 'text-neon-purple',
  },
  {
    href: '/homework',
    label: 'Homework Solver',
    description: 'Step-by-step solutions for any subject',
    icon: FileText,
    color: 'from-neon-indigo to-neon-blue',
    iconColor: 'text-neon-indigo',
  },
  {
    href: '/pdf',
    label: 'Document Analysis',
    description: 'Upload and analyze PDFs, documents, and notes',
    icon: BookOpen,
    color: 'from-neon-blue to-neon-cyan',
    iconColor: 'text-neon-blue',
  },
  {
    href: '/notes',
    label: 'Smart Notes',
    description: 'Create, organize, and enhance study notes',
    icon: SquareLibrary,
    color: 'from-neon-cyan to-neon-pink',
    iconColor: 'text-neon-cyan',
  },
  {
    href: '/quiz',
    label: 'Quiz Generator',
    description: 'Generate practice quizzes from any topic',
    icon: HelpCircle,
    color: 'from-neon-pink to-neon-purple',
    iconColor: 'text-neon-pink',
  },
  {
    href: '/flashcards',
    label: 'Flashcards',
    description: 'Spaced repetition flashcards for memorization',
    icon: FlashcardsIcon,
    color: 'from-purple-500 to-pink-500',
    iconColor: 'text-purple-500',
  },
  {
    href: '/exam',
    label: 'Exam Preparation',
    description: 'Study plans, schedules, and progress tracking',
    icon: Target,
    color: 'from-indigo-500 to-purple-500',
    iconColor: 'text-indigo-500',
  },
  {
    href: '/voice',
    label: 'Voice Tutor',
    description: 'Speech-to-text and text-to-speech tutoring',
    icon: Mic2,
    color: 'from-cyan-500 to-blue-500',
    iconColor: 'text-cyan-500',
  },
];

const stats = [
  { label: 'Conversations', value: '0', icon: MessageSquare, color: 'text-neon-purple' },
  { label: 'Notes Created', value: '0', icon: SquareLibrary, color: 'text-neon-indigo' },
  { label: 'Quizzes Taken', value: '0', icon: HelpCircle, color: 'text-neon-blue' },
  { label: 'Study Hours', value: '0', icon: Clock, color: 'text-neon-cyan' },
];

export default function DashboardPage() {
  const [conversationCount, setConversationCount] = useState(0);
  const [noteCount, setNoteCount] = useState(0);
  const [quizCount, setQuizCount] = useState(0);
  const [studyHours, setStudyHours] = useState(0);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const [convs, notes, quizzes, sessions] = await Promise.all([
        fetch('/api/conversations').then(r => r.json()).catch(() => []),
        fetch('/api/notes').then(r => r.json()).catch(() => []),
        fetch('/api/quizzes').then(r => r.json()).catch(() => []),
        fetch('/api/study-sessions').then(r => r.json()).catch(() => []),
      ]);
      setConversationCount(convs.length || 0);
      setNoteCount(notes.length || 0);
      setQuizCount(quizzes.length || 0);
      const totalMinutes = sessions.reduce((sum: number, s: any) => sum + (s.durationMinutes || 0), 0);
      setStudyHours(Math.round(totalMinutes / 60 * 10) / 10);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-neon-purple/10 via-neon-indigo/5 to-neon-blue/10 p-8 border border-neon-purple/20">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-neon-purple/20 via-transparent to-transparent" />
          <div className="relative flex flex-col items-start gap-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-neon-purple to-neon-indigo flex items-center justify-center">
                <Sparkles className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-neon-purple to-neon-indigo bg-clip-text text-transparent">
                  Welcome back
                </h1>
                <p className="text-muted-foreground">
                  Your premium AI study companion powered by local Ollama models
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/chat">
                  <Plus className="h-4 w-4 mr-2" />
                  New Conversation
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/exam">
                  <Target className="h-4 w-4 mr-2" />
                  Create Study Plan
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            const value = i === 0 ? conversationCount : i === 1 ? noteCount : i === 2 ? quizCount : studyHours;
            return (
              <Card key={stat.label} className="hover:border-neon-purple/30 transition-colors">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                      <p className="text-3xl font-bold mt-1">{value}</p>
                    </div>
                    <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center', stat.color + '/20')}>
                      <Icon className={cn('h-6 w-6', stat.color)} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Features Grid */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Study Tools</h2>
            <p className="text-muted-foreground">Choose a tool to start studying</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link
                  key={feature.href}
                  href={feature.href}
                  className="group relative block"
                >
                  <Card className="h-full hover:border-neon-purple/30 transition-all duration-300 group-hover:shadow-lg group-hover:shadow-neon-purple/10">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center mb-4', feature.color + '/20')}>
                        <Icon className={cn('h-6 w-6', feature.iconColor)} />
                      </div>
                      <h3 className="font-semibold text-lg mb-2">{feature.label}</h3>
                      <p className="text-sm text-muted-foreground flex-1 mb-4">{feature.description}</p>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-neon-purple font-medium group-hover:underline">
                          Open
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-neon-purple transition-colors" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="hover:border-neon-purple/30 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-neon-purple" />
                AI Tutor
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                Start a conversation with the AI tutor for personalized explanations, step-by-step guidance, and follow-up questions.
              </p>
              <Button asChild className="w-full">
                <Link href="/chat?mode=tutor">
                  Start Tutoring Session
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:border-neon-purple/30 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-neon-indigo" />
                Exam Preparation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                Create structured study plans, track your progress, and get AI-generated revision recommendations for upcoming exams.
              </p>
              <Button asChild variant="outline" className="w-full">
                <Link href="/exam">
                  Create Study Plan
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-neon-blue" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-muted-foreground">
              <p>No recent activity yet</p>
              <p className="text-sm mt-2">Start a conversation or create a note to see activity here</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}