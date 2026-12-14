'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  MessageSquare,
  FileText,
  BookOpen,
  HelpCircle,
  SquareLibrary,
  Target,
  Mic2,
  Settings,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

const navigation = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/chat', label: 'AI Chat', icon: MessageSquare },
  { href: '/homework', label: 'Homework Solver', icon: FileText },
  { href: '/pdf', label: 'Document Analysis', icon: BookOpen },
  { href: '/notes', label: 'Smart Notes', icon: SquareLibrary },
  { href: '/quiz', label: 'Quiz Generator', icon: HelpCircle },
  { href: '/flashcards', label: 'Flashcards', icon: SquareLibrary },
  { href: '/exam', label: 'Exam Preparation', icon: Target },
  { href: '/voice', label: 'Voice Tutor', icon: Mic2 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen border-r bg-card/95 backdrop-blur-sm transition-all duration-300 flex flex-col',
        isCollapsed ? 'w-16' : 'w-72'
      )}
      aria-label="Main navigation"
    >
      <div className="flex h-16 items-center justify-between border-b px-4">
        <Link href="/" className="flex items-center gap-2" aria-label="NEON Home">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-neon-purple to-neon-indigo">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          {!isCollapsed && (
            <span className="font-bold text-lg bg-gradient-to-r from-neon-purple to-neon-indigo bg-clip-text text-transparent">
              NEON
            </span>
          )}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="h-8 w-8"
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <ScrollArea className="flex-1 overflow-y-auto px-2 py-3">
        <nav className="space-y-1" aria-label="Main navigation">
          {navigation.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-gradient-to-r from-neon-purple/20 to-neon-indigo/20 text-neon-purple'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  isCollapsed && 'justify-center'
                )}
                aria-current={isActive ? 'page' : undefined}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <Separator className="my-4" />

        <div className="space-y-1">
          {navigation.slice(0, 3).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={`quick-${item.href}`}
                className={cn(
                  'flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-all',
                  isCollapsed && 'justify-center'
                )}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                {!isCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </div>
      </ScrollArea>

      <div className="border-t p-4">
        {!isCollapsed && (
          <div className="rounded-lg bg-gradient-to-br from-neon-purple/10 to-neon-indigo/10 p-4">
            <p className="text-xs text-muted-foreground mb-2">Quick Actions</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" className="h-auto py-2">
                <Plus className="h-3 w-3 mr-1" />
                <span>New Chat</span>
              </Button>
              <Button variant="outline" size="sm" className="h-auto py-2">
                <SquareLibrary className="h-3 w-3 mr-1" />
                <span>Notes</span>
              </Button>
              <Button variant="outline" size="sm" className="h-auto py-2">
                <HelpCircle className="h-3 w-3 mr-1" />
                <span>Quiz</span>
              </Button>
              <Button variant="outline" size="sm" className="h-auto py-2">
                <Target className="h-3 w-3 mr-1" />
                <span>Exam Plan</span>
              </Button>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="flex flex-col items-center gap-2">
            <Button variant="outline" size="icon" title="New Chat">
              <Plus className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" title="Notes">
              <SquareLibrary className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" title="Quiz">
              <HelpCircle className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" title="Exam Plan">
              <Target className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}