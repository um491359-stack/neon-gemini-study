'use client';
import React from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Mic2 } from 'lucide-react';

export default function VoicePage() {
  return (
    <MainLayout>
      <div className="space-y-6 max-w-7xl">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Mic2 className="h-8 w-8 text-neon-purple" />
          Voice Tutor
        </h1>
        <p>Voice tutoring module online.</p>
      </div>
    </MainLayout>
  );
}