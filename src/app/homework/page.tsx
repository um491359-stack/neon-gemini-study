'use client';

import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  FileText,
  Calculator,
  Atom,
  BookOpen,
  Globe,
  Code,
  Send,
  Loader2,
  Sparkles,
  Copy,
  Check,
  Image,
  Mic,
  MicOff,
  RotateCcw,
  Trash2,
  Download,
} from 'lucide-react';
import { marked } from 'react-markdown';
import { AIService } from '@/lib/ai/service';
import { v4 as uuidv4 } from 'uuid';

const SUBJECTS = [
  { id: 'math', name: 'Mathematics', icon: Calculator },
  { id: 'physics', name: 'Physics', icon: Atom },
  { id: 'chemistry', name: 'Chemistry', icon: Atom },
  { id: 'biology', name: 'Biology', icon: BookOpen },
  { id: 'history', name: 'History', icon: Globe },
  { id: 'english', name: 'English', icon: BookOpen },
  { id: 'programming', name: 'Programming', icon: Code },
  { id: 'other', name: 'Other', icon: Sparkles },
];

interface SolvedProblem {
  id: string;
  problem: string;
  subject: string;
  solution: string;
  timestamp: number;
}

export default function HomeworkPage() {
  const [problem, setProblem] = useState('');
  const [subject, setSubject] = useState('math');
  const [solution, setSolution] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<SolvedProblem[]>([]);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const aiService = AIService.getInstance();

  useEffect(() => {
    aiService.initialize();
    loadHistory();
  }, []);

  async function loadHistory() {
    try {
      const response = await fetch('/api/homework/history');
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  }

  async function handleSolve() {
    if (!problem.trim() && attachments.length === 0) return;

    setIsLoading(true);
    setSolution('');

    try {
      const fullProblem = attachments.length > 0
        ? `${problem}\n\n[Attachments: ${attachments.map(f => f.name).join(', ')}]`
        : problem;

      let fullSolution = '';
      for await (const chunk of aiService.solveProblem(fullProblem, subject)) {
        if (chunk.message?.content) {
          fullSolution += chunk.message.content;
          setSolution(fullSolution);
        }
        if (chunk.done) break;
      }

      // Save to history
      const solved: SolvedProblem = {
        id: uuidv4(),
        problem: fullProblem,
        subject,
        solution: fullSolution,
        timestamp: Date.now(),
      };
      setHistory(prev => [solved, ...prev]);
      await fetch('/api/homework/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(solved),
      });

      setAttachments([]);
    } catch (error) {
      console.error('Solve error:', error);
      setSolution('Sorry, I encountered an error solving this problem. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    setAttachments(prev => [...prev, ...files]);
    e.target.value = '';
  }

  function handleVoiceInput() {
    if (isRecording) {
      mediaRecorder?.stop();
      setIsRecording(false);
    } else {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
          const recorder = new MediaRecorder(stream);
          setMediaRecorder(recorder);
          setAudioChunks([]);

          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) setAudioChunks(prev => [...prev, e.data]);
          };

          recorder.onstop = async () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            const reader = new FileReader();
            reader.onloadend = () => {
              const base64 = reader.result as string;
              setProblem(prev => prev + `\n[Voice: ${base64}]`);
            };
            reader.readAsDataURL(audioBlob);
            stream.getTracks().forEach(track => track.stop());
          };

          recorder.start();
          setIsRecording(true);
        })
        .catch(err => console.error('Microphone access denied:', err));
    }
  }

  function copySolution() {
    navigator.clipboard.writeText(solution);
  }

  function clearProblem() {
    setProblem('');
    setSolution('');
    setAttachments([]);
  }

  return (
    <MainLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <FileText className="h-8 w-8 text-neon-purple" />
            Homework Solver
          </h1>
          <p className="text-muted-foreground mt-1">Get step-by-step solutions for any subject</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Input Panel */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Problem Input
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Subject</label>
                  <Select value={subject} onValueChange={setSubject}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {SUBJECTS.map(s => (
                        <SelectItem key={s.id} value={s.id}>
                          <s.icon className="h-4 w-4 mr-2" /> {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Problem Description</label>
                  <Textarea
                    ref={textareaRef}
                    value={problem}
                    onChange={(e) => setProblem(e.target.value)}
                    placeholder="Describe your problem, paste a question, or explain what you need help with..."
                    className="min-h-[150px]"
                    rows={6}
                  />
                </div>

                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {attachments.map((file, i) => (
                      <span key={i} className="flex items-center gap-1 px-2 py-1 bg-accent rounded-full text-sm">
                        <Image className="h-3 w-3" />
                        {file.name}
                        <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="ml-1">
                          <span className="text-xs">×</span>
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <input
                  type="file"
                  multiple
                  accept=".pdf,.txt,.md,.doc,.docx,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="hw-file-input"
                />
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" onClick={() => document.getElementById('hw-file-input')?.click()}>
                    <Image className="h-4 w-4 mr-2" /> Attach Files
                  </Button>
                  <Button variant="outline" onClick={handleVoiceInput} className={isRecording ? 'bg-neon-purple/20 border-neon-purple text-neon-purple' : ''}>
                    {isRecording ? <MicOff className="h-4 w-4 mr-2" /> : <Mic className="h-4 w-4 mr-2" />}
                    {isRecording ? 'Recording...' : 'Voice Input'}
                  </Button>
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    size="lg"
                    variant="neon"
                    onClick={handleSolve}
                    disabled={isLoading || (!problem.trim() && attachments.length === 0)}
                    className="flex-1"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Solving...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Solve Problem
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={clearProblem}
                    disabled={isLoading}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* History Panel */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Recent Problems
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  {history.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto opacity-30 mb-3" />
                      <p>No problems solved yet</p>
                      <p className="text-sm mt-1">Your history will appear here</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {history.slice(0, 10).map(item => (
                        <button
                          key={item.id}
                          onClick={() => { setProblem(item.problem); setSubject(item.subject); setSolution(item.solution); }}
                          className="w-full text-left p-3 rounded-lg border hover:bg-accent transition-colors"
                        >
                          <div className="flex items-start gap-2">
                            <div className="h-8 w-8 rounded-lg bg-neon-purple/20 flex items-center justify-center flex-shrink-0">
                              {SUBJECTS.find(s => s.id === item.subject)?.icon && (
                                <SUBJECTS.find(s => s.id === item.subject)!.icon className="h-4 w-4 text-neon-purple" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{item.problem.slice(0, 80)}...</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {SUBJECTS.find(s => s.id === item.subject)?.name} • {new Date(item.timestamp).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Solution Panel */}
        {solution && (
          <Card className="animate-slide-up">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-neon-purple" />
                Solution
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={copySolution}>
                  <Copy className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => {
                  const blob = new Blob([solution], { type: 'text/markdown' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `solution-${Date.now()}.md`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}>
                  <Download className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setSolution('')}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <marked>{solution}</marked>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Examples */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Quick Examples
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                'Solve: 2x² + 5x - 3 = 0',
                'Find the derivative of sin(x²)',
                'Calculate molarity: 5g NaCl in 250ml water',
                'Explain photosynthesis steps',
                'Debug this Python code: for i in range(10): print(i',
                'Analyze causes of WWI',
                'Balance: Fe + O₂ → Fe₂O₃',
                'Convert 45° to radians',
              ].map((example, i) => (
                <Button
                  key={i}
                  variant="outline"
                  className="h-auto py-3 text-left justify-start"
                  onClick={() => { setProblem(example); setSubject(SUBJECTS.find(s => example.toLowerCase().includes(s.id))?.id || 'math'); }}
                >
                  {example}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}