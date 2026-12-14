'use client';
import React from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { SquareLibrary } from 'lucide-react';

export default function FlashcardsPage() {
  return (
    <MainLayout>
      <div className="space-y-6 max-w-7xl">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <SquareLibrary className="h-8 w-8 text-neon-purple" />
          Flashcards
        </h1>
        <p>Flashcards study module is ready for review.</p>
      </div>
    </MainLayout>
  );
}