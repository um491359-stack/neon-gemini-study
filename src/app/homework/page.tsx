'use client';
import React from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { FileText } from 'lucide-react';

export default function HomeworkPage() {
  return (
    <MainLayout>
      <div className="space-y-6 max-w-7xl">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <FileText className="h-8 w-8 text-neon-purple" />
          Homework Solver
        </h1>
        <p>Solver module is currently being optimized.</p>
      </div>
    </MainLayout>
  );
}