'use client';
import React from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { HelpCircle } from 'lucide-react';

export default function QuizPage() {
  return (
    <MainLayout>
      <div className="space-y-6 max-w-7xl">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <HelpCircle className="h-8 w-8 text-neon-purple" />
          Quiz Generator
        </h1>
        <p>Quiz generator module online.</p>
      </div>
    </MainLayout>
  );
}