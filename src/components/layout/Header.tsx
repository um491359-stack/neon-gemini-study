'use client';

import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Menu, Cpu, Wifi, WifiOff, Sparkles, Bell } from 'lucide-react';

interface HeaderProps {
  onMenuClick: () => void;
  isSidebarCollapsed: boolean;
}

export function Header({ onMenuClick, isSidebarCollapsed }: HeaderProps) {
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModelState] = useState<string>('');
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'checking'>('checking');
  const [theme, setThemeState] = useState<'dark' | 'light' | 'system'>('dark');

  useEffect(() => {
    loadSettings();
    checkConnection();
  }, []);

  async function loadSettings() {
    try {
      const [baseUrlRes, modelRes, themeRes] = await Promise.all([
        fetch('/api/settings/ollamaBaseUrl').then(r => r.json()).catch(() => ({ value: 'http://localhost:11434' })),
        fetch('/api/settings/selectedModel').then(r => r.json()).catch(() => ({ value: '' })),
        fetch('/api/settings/theme').then(r => r.json()).catch(() => ({ value: 'dark' })),
      ]);
      const baseUrl = baseUrlRes.value || 'http://localhost:11434';
      setSelectedModelState(modelRes.value || '');
      setThemeState((themeRes.value as 'dark' | 'light' | 'system') || 'dark');
      await fetchModels(baseUrl);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  async function fetchModels(baseUrl: string) {
    try {
      const response = await fetch(`${baseUrl}/api/tags`);
      if (response.ok) {
        const data = await response.json();
        setModels(data.models?.map((m: any) => m.name) || []);
      }
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }
  }

  async function checkConnection() {
    try {
      const baseUrlRes = await fetch('/api/settings/ollamaBaseUrl').then(r => r.json()).catch(() => ({ value: 'http://localhost:11434' }));
      const baseUrl = baseUrlRes.value || 'http://localhost:11434';
      const response = await fetch(`${baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(5000)
      });
      setConnectionStatus(response.ok ? 'connected' : 'disconnected');
    } catch {
      setConnectionStatus('disconnected');
    }
  }

  async function handleModelChange(model: string) {
    setSelectedModelState(model);
    await fetch('/api/settings/selectedModel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: model }),
    });
  }

  async function handleThemeChange(newTheme: 'dark' | 'light' | 'system') {
    setThemeState(newTheme);
    await fetch('/api/settings/theme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: newTheme }),
    });
    if (newTheme === 'dark' || (newTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-30 h-16 border-b bg-background/95 backdrop-blur-sm transition-all duration-300 flex items-center justify-between px-4',
        isSidebarCollapsed ? 'left-16' : 'left-72'
      )}
      role="banner"
    >
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          aria-label="Toggle menu"
          className="lg:hidden h-10 w-10"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {!isSidebarCollapsed && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-accent/50 border">
            <span className="text-xs font-medium text-muted-foreground">NEON</span>
            <span className="text-xs px-2 py-0.5 rounded bg-neon-purple/20 text-neon-purple">Gemini Study</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-10 w-10" disabled>
              {connectionStatus === 'connected' ? (
                <Wifi className="h-5 w-5 text-green-500" />
              ) : connectionStatus === 'checking' ? (
                <Cpu className="h-5 w-5 text-yellow-500 animate-pulse" />
              ) : (
                <WifiOff className="h-5 w-5 text-red-500" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="start">
            <div className="flex items-center gap-2">
              {connectionStatus === 'connected' && <span className="text-green-500">●</span>}
              {connectionStatus === 'checking' && <span className="text-yellow-500 animate-pulse">●</span>}
              {connectionStatus === 'disconnected' && <span className="text-red-500">●</span>}
              <span className="capitalize">{connectionStatus}</span>
            </div>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger>
            <div className="inline-flex">
              <Select value={selectedModel} onValueChange={handleModelChange} disabled={models.length === 0}>
                <SelectTrigger className="w-[200px] min-w-0">
                  <SelectValue placeholder="Select model..." />
                </SelectTrigger>
                <SelectContent>
                  {models.length === 0 ? (
                    <SelectItem value="_none" disabled className="text-muted-foreground text-center py-4">
                      No models found.
                    </SelectItem>
                  ) : (
                    models.map((model) => (
                      <SelectItem key={model} value={model}>
                        {model}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="start">
            AI Model
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger>
            <div className="inline-flex">
              <Select value={theme} onValueChange={handleThemeChange}>
                <SelectTrigger className="w-[140px] min-w-0">
                  <SelectValue placeholder="Theme" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="start">
            Theme
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-10 w-10 relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-neon-purple" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="end">
            Notifications
          </TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-neon-purple to-neon-indigo flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="px-4 py-2 border-b">
              <p className="font-medium">NEON User</p>
              <p className="text-xs text-muted-foreground">Premium Plan</p>
            </div>
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive">Sign Out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}