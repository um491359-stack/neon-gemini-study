'use client';

import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  Cpu,
  Database,
  Palette,
  Shield,
  Bell,
  Sparkles,
  Download,
  Upload,
  Trash2,
  CheckCircle,
  AlertCircle,
  Wifi,
  WifiOff,
  Loader2,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export default function SettingsPage() {
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [selectedModel, setSelectedModelState] = useState('');
  const [models, setModels] = useState<string[]>([]);
  const [theme, setThemeState] = useState<'dark' | 'light' | 'system'>('dark');
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'checking'>('checking');
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const [urlRes, modelRes, themeRes] = await Promise.all([
        fetch('/api/settings/ollamaBaseUrl').then(r => r.ok ? r.json() : { value: 'http://localhost:11434' }),
        fetch('/api/settings/selectedModel').then(r => r.ok ? r.json() : { value: '' }),
        fetch('/api/settings/theme').then(r => r.ok ? r.json() : { value: 'dark' }),
      ]);
      const url = urlRes.value || 'http://localhost:11434';
      setOllamaUrl(url);
      setSelectedModelState(modelRes.value || '');
      setThemeState((themeRes.value as 'dark' | 'light' | 'system') || 'dark');
      await fetchModels(url);
      checkConnection(url);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  async function fetchModels(baseUrl: string) {
    setIsLoadingModels(true);
    try {
      const response = await fetch(`${baseUrl}/api/tags`);
      if (response.ok) {
        const data = await response.json();
        setModels(data.models?.map((m: any) => m.name) || []);
      }
    } catch (error) {
      console.error('Failed to fetch models:', error);
      setModels([]);
    } finally {
      setIsLoadingModels(false);
    }
  }

  async function checkConnection(url: string) {
    setConnectionStatus('checking');
    try {
      const response = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(5000) });
      setConnectionStatus(response.ok ? 'connected' : 'disconnected');
    } catch {
      setConnectionStatus('disconnected');
    }
  }

  async function handleOllamaUrlChange(url: string) {
    setOllamaUrl(url);
    await fetch('/api/settings/ollamaBaseUrl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: url })
    });
    await fetchModels(url);
    checkConnection(url);
  }

  async function handleModelChange(model: string) {
    setSelectedModelState(model);
    await fetch('/api/settings/selectedModel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: model })
    });
    toast({ title: 'Model updated', description: `Now using ${model}` });
  }

  async function handleThemeChange(newTheme: 'dark' | 'light' | 'system') {
    setThemeState(newTheme);
    await fetch('/api/settings/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: newTheme })
    });
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  }

  return (
    <MainLayout>
      <div className="space-y-6 max-w-4xl">
        <h1 className="text-3xl font-bold">Settings</h1>
        <Tabs defaultValue="ai" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="ai">AI & Models</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
            <TabsTrigger value="data">Data</TabsTrigger>
          </TabsList>
          <TabsContent value="ai">
            <Card>
              <CardContent className="space-y-4 pt-6">
                <div className="flex items-center gap-4">
                  <div className={cn('h-3 w-3 rounded-full', connectionStatus === 'connected' ? 'bg-green-500' : 'bg-red-500')} />
                  <span>{connectionStatus}</span>
                </div>
                <Label>Ollama Server URL</Label>
                <Input value={ollamaUrl} onChange={(e) => handleOllamaUrlChange(e.target.value)} />
                <Label>Select Model</Label>
                <Select value={selectedModel} onValueChange={handleModelChange}>
                  <SelectTrigger><SelectValue placeholder="Select a model..." /></SelectTrigger>
                  <SelectContent>
                    {models.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="appearance">
            <Card>
              <CardContent className="pt-6">
                <Label>Color Scheme</Label>
                <Select value={theme} onValueChange={handleThemeChange}>
                  <SelectTrigger><SelectValue/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="light">Light</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}