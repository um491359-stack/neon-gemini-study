'use client';

import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  Target,
  Plus,
  Loader2,
  Sparkles,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Trash2,
  Edit,
  Play,
  Pause,
  BarChart3,
  BookOpen,
  Pen,
  Download,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { AIService } from '@/lib/ai/service';
import { v4 as uuidv4 } from 'uuid';

interface StudyPlan {
  id: string;
  name: string;
  description?: string;
  subjects: string[];
  startDate: number;
  endDate: number;
  dailyGoalMinutes: number;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
  schedule?: StudyDay[];
}

interface StudyDay {
  day: number;
  date: string;
  topics: StudyTopic[];
  totalMinutes: number;
}

interface StudyTopic {
  subject: string;
  topic: string;
  durationMinutes: number;
  activity: 'study' | 'review' | 'practice';
}

interface StudySession {
  id: string;
  planId?: string;
  subject: string;
  durationMinutes: number;
  notes?: string;
  completedAt: number;
}

export default function ExamPage() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [currentPlan, setCurrentPlan] = useState<StudyPlan | null>(null);
  const [activeTimer, setActiveTimer] = useState<{ subject: string; startTime: number; planId?: string } | null>(null);
  const [timerInterval, setTimerInterval] = useState<NodeJS.Timeout | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateSubjects, setGenerateSubjects] = useState('');
  const [generateDays, setGenerateDays] = useState(30);
  const [generateHours, setGenerateHours] = useState(2);
  const [generateKnowledge, setGenerateKnowledge] = useState('');
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanSubjects, setNewPlanSubjects] = useState('');
  const [newPlanDays, setNewPlanDays] = useState(30);
  const [newPlanHours, setNewPlanHours] = useState(2);
  const [editingPlan, setEditingPlan] = useState<StudyPlan | null>(null);
  const [showSessionsDialog, setShowSessionsDialog] = useState(false);
  const [selectedPlanForSessions, setSelectedPlanForSessions] = useState<StudyPlan | null>(null);

  const aiService = AIService.getInstance();

  useEffect(() => {
    aiService.initialize();
    loadPlans();
    loadSessions();
  }, []);

  useEffect(() => {
    if (activeTimer) {
      const interval = setInterval(() => {
        setElapsedTime(Date.now() - activeTimer.startTime);
      }, 1000);
      setTimerInterval(interval);
      return () => clearInterval(interval);
    }
  }, [activeTimer]);

  async function loadPlans() {
    try {
      const response = await fetch('/api/study-plans');
      if (response.ok) {
        const data = await response.json();
        setPlans(data);
      }
    } catch (error) {
      console.error('Failed to load plans:', error);
    }
  }

  async function loadSessions() {
    try {
      const response = await fetch('/api/study-sessions');
      if (response.ok) {
        const data = await response.json();
        setSessions(data);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  }

  async function handleGeneratePlan() {
    if (!generateSubjects.trim()) return;
    setIsGenerating(true);
    try {
      const subjects = generateSubjects.split(',').map(s => s.trim()).filter(Boolean);
      let fullResponse = '';
      for await (const chunk of (aiService as any).generateStudyPlan(
        subjects,
        generateDays,
        generateHours,
        generateKnowledge
      )) {
        if (chunk.message?.content) {
          fullResponse += chunk.message.content;
        }
        if (chunk.done) break;
      }

      let planData: any = null;
      try {
        const jsonMatch = fullResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          planData = JSON.parse(jsonMatch[0]);
        }
      } catch {
        // Fallback
      }

      if (!planData) {
        planData = {
          name: `Study Plan: ${subjects.join(', ')}`,
          description: `AI-generated ${generateDays}-day plan for ${subjects.join(', ')}`,
          subjects,
          startDate: Date.now(),
          endDate: Date.now() + generateDays * 24 * 60 * 60 * 1000,
          dailyGoalMinutes: generateHours * 60,
          schedule: [],
        };
      }

      const response = await fetch('/api/study-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(planData),
      });
      if (response.ok) {
        const plan = await response.json();
        setPlans(prev => [plan, ...prev]);
        setGenerateSubjects('');
        setGenerateKnowledge('');
        setShowGenerateDialog(false);
      }
    } catch (error) {
      console.error('Generate plan failed:', error);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleCreatePlan() {
    if (!newPlanName.trim() || !newPlanSubjects.trim()) return;
    const subjects = newPlanSubjects.split(',').map(s => s.trim()).filter(Boolean);
    const startDate = Date.now();
    const endDate = startDate + newPlanDays * 24 * 60 * 60 * 1000;

    try {
      const response = await fetch('/api/study-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPlanName,
          subjects,
          startDate,
          endDate,
          dailyGoalMinutes: newPlanHours * 60,
        }),
      });
      if (response.ok) {
        const plan = await response.json();
        setPlans(prev => [plan, ...prev]);
        setNewPlanName('');
        setNewPlanSubjects('');
        setShowCreateDialog(false);
      }
    } catch (error) {
      console.error('Create plan failed:', error);
    }
  }

  function startTimer(subject: string, planId?: string) {
    setActiveTimer({ subject, startTime: Date.now(), planId });
    setElapsedTime(0);
  }

  function stopTimer() {
    if (activeTimer && timerInterval) {
      clearInterval(timerInterval);
      const durationMinutes = Math.round(elapsedTime / 60000);
      if (durationMinutes > 0) {
        const session: StudySession = {
          id: uuidv4(),
          planId: activeTimer.planId,
          subject: activeTimer.subject,
          durationMinutes,
          completedAt: Date.now(),
        };
        setSessions(prev => [session, ...prev]);
        fetch('/api/study-sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(session),
        }).catch(console.error);
      }
    }
    setActiveTimer(null);
    setElapsedTime(0);
    if (timerInterval) clearInterval(timerInterval);
  }

  function formatTime(ms: number) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  function formatDate(date: number) {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getPlanProgress(plan: StudyPlan) {
    const now = Date.now();
    if (now < plan.startDate) return 0;
    if (now > plan.endDate) return 100;
    const total = plan.endDate - plan.startDate;
    const elapsed = now - plan.startDate;
    return Math.round((elapsed / total) * 100);
  }

  function getTodaysStudyTime(planId?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStart = today.getTime();
    const todayEnd = todayStart + 24 * 60 * 60 * 1000;
    return sessions
      .filter(s => (!planId || s.planId === planId) && s.completedAt >= todayStart && s.completedAt < todayEnd)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }

  function getWeeklyStats() {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentSessions = sessions.filter(s => s.completedAt >= weekAgo);
    const totalMinutes = recentSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const bySubject = recentSessions.reduce((acc, s) => {
      acc[s.subject] = (acc[s.subject] || 0) + s.durationMinutes;
      return acc;
    }, {} as Record<string, number>);
    return { totalMinutes, totalHours: Math.round(totalMinutes / 60 * 10) / 10, bySubject };
  }

  return (
    <MainLayout>
      <div className="space-y-6 max-w-7xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Target className="h-8 w-8 text-neon-purple" />
              Exam Preparation
            </h1>
            <p className="text-muted-foreground mt-1">Study plans, schedules, and progress tracking</p>
          </div>
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Sparkles className="h-4 w-4 mr-2" /> Generate with AI
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Generate Study Plan with AI</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Input
                    value={generateSubjects}
                    onChange={(e) => setGenerateSubjects(e.target.value)}
                    placeholder="Subjects (comma-separated, e.g., 'Math, Physics, Chemistry')"
                  />
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="text-sm font-medium mb-1 block">Days Until Exam</label>
                      <Input type="number" min={1} max={365} value={generateDays} onChange={(e) => setGenerateDays(parseInt(e.target.value))} />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Hours Per Day</label>
                      <Input type="number" min={0.5} max={12} step={0.5} value={generateHours} onChange={(e) => setGenerateHours(parseFloat(e.target.value))} />
                    </div>
                  </div>
                  <Textarea
                    value={generateKnowledge}
                    onChange={(e) => setGenerateKnowledge(e.target.value)}
                    placeholder="Current knowledge level (optional)..."
                    className="min-h-[100px]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>Cancel</Button>
                  <Button onClick={handleGeneratePlan} disabled={isGenerating || !generateSubjects.trim()}>
                    {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <> <Sparkles className="h-4 w-4 mr-2" /> Generate Plan</> }
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="neon">
                  <Plus className="h-4 w-4 mr-2" /> New Plan
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Study Plan</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Input
                    value={newPlanName}
                    onChange={(e) => setNewPlanName(e.target.value)}
                    placeholder="Plan name (e.g., 'Final Exams 2024')"
                    autoFocus
                  />
                  <Input
                    value={newPlanSubjects}
                    onChange={(e) => setNewPlanSubjects(e.target.value)}
                    placeholder="Subjects (comma-separated)"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium mb-1 block">Days</label>
                      <Input type="number" min={1} max={365} value={newPlanDays} onChange={(e) => setNewPlanDays(parseInt(e.target.value))} />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Hours/Day</label>
                      <Input type="number" min={0.5} max={12} step={0.5} value={newPlanHours} onChange={(e) => setNewPlanHours(parseFloat(e.target.value))} />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
                  <Button onClick={handleCreatePlan} disabled={!newPlanName.trim() || !newPlanSubjects.trim()}>Create</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Active Timer */}
        {activeTimer && (
          <Card className="border-neon-purple/50 bg-neon-purple/5 animate-pulse">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-neon-purple/20 flex items-center justify-center">
                    <Clock className="h-6 w-6 text-neon-purple" />
                  </div>
                  <div>
                    <p className="font-medium">Studying: {activeTimer.subject}</p>
                    <p className="text-sm text-muted-foreground">Session timer active</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-mono font-bold tabular-nums text-neon-purple">{formatTime(elapsedTime)}</span>
                  <Button variant="destructive" size="lg" onClick={stopTimer}>
                    <Pause className="h-5 w-5 mr-2" /> Stop & Save
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Weekly Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(() => {
            const stats = getWeeklyStats();
            return [
              { label: 'This Week', value: `${stats.totalHours}h`, icon: Clock, color: 'text-neon-purple' },
              { label: 'Sessions', value: sessions.filter(s => s.completedAt >= Date.now() - 7*24*60*60*1000).length.toString(), icon: BookOpen, color: 'text-neon-indigo' },
              { label: 'Active Plans', value: plans.filter(p => p.isActive).length.toString(), icon: Target, color: 'text-neon-blue' },
              { label: 'Avg/Day', value: `${Math.round(stats.totalMinutes / 7)}m`, icon: BarChart3, color: 'text-neon-cyan' },
            ].map((stat, i) => (
              <Card key={i}>
                <CardContent className="p-6 text-center">
                  <stat.icon className={cn('h-10 w-10 mx-auto mb-2', stat.color)} />
                  <p className="text-3xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            ));
          })()}
        </div>

        {/* Study Plans */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Study Plans
            </CardTitle>
          </CardHeader>
          <CardContent>
            {plans.length === 0 ? (
              <div className="text-center py-12">
                <Target className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
                <h3 className="text-xl font-bold mb-2">No study plans yet</h3>
                <p className="text-muted-foreground mb-6">Create a plan or generate one with AI</p>
                <div className="flex gap-3 justify-center">
                  <Button variant="outline" onClick={() => setShowCreateDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" /> Create Manually
                  </Button>
                  <Button variant="neon" onClick={() => setShowGenerateDialog(true)}>
                    <Sparkles className="h-4 w-4 mr-2" /> Generate with AI
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {plans.map(plan => (
                  <div
                    key={plan.id}
                    className={cn(
                      'p-4 rounded-lg border transition-colors',
                      currentPlan?.id === plan.id ? 'border-neon-purple bg-neon-purple/10' : 'hover:bg-accent'
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-lg">{plan.name}</h3>
                          {plan.isActive && <span className="px-2 py-0.5 rounded-full text-xs bg-green-500/20 text-green-500">Active</span>}
                          {!plan.isActive && <span className="px-2 py-0.5 rounded-full text-xs bg-muted text-muted-foreground">Inactive</span>}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{plan.subjects.join(', ')}</p>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <span><Calendar className="h-3.5 w-3.5 inline mr-1" /> {formatDate(plan.startDate)} - {formatDate(plan.endDate)}</span>
                          <span><Clock className="h-3.5 w-3.5 inline mr-1" /> {plan.dailyGoalMinutes}min daily goal</span>
                          <span>Today: {getTodaysStudyTime(plan.id)}min</span>
                        </div>
                        {plan.schedule && plan.schedule.length > 0 && (
                          <div className="mt-3">
                            <p className="text-sm font-medium mb-2">Upcoming:</p>
                            <div className="flex flex-wrap gap-2">
                              {plan.schedule.slice(0, 3).map(day => (
                                <span key={day.day} className="px-2 py-1 rounded text-xs bg-muted text-muted-foreground">
                                  Day {day.day}: {day.topics.map(t => t.topic).join(', ')}
                                </span>
                              ))}
                              {plan.schedule.length > 3 && (
                                <span className="px-2 py-1 rounded text-xs bg-neon-purple/20 text-neon-purple">
                                  +{plan.schedule.length - 3} more days
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 ml-4">
                        <Progress value={getPlanProgress(plan)} className="h-2 w-48" />
                        <span className="text-sm text-muted-foreground">{getPlanProgress(plan)}% complete</span>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCurrentPlan(plan)}>
                            <BookOpen className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setSelectedPlanForSessions(plan); setShowSessionsDialog(true); }}>
                            <BarChart3 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingPlan(plan)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => {
                            if (confirm('Delete this plan?')) {
                              fetch(`/api/study-plans/${plan.id}`, { method: 'DELETE' });
                              setPlans(prev => prev.filter(p => p.id !== plan.id));
                            }
                          }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Timer */}
        {!activeTimer && plans.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Quick Study Timer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {plans.filter(p => p.isActive).flatMap(plan =>
                  plan.subjects.map(subject => (
                    <Button
                      key={`${plan.id}-${subject}`}
                      variant="outline"
                      className="h-auto py-4"
                      onClick={() => startTimer(subject, plan.id)}
                    >
                      <Clock className="h-5 w-5 mr-2" />
                      <div className="text-left">
                        <p className="font-medium">{subject}</p>
                        <p className="text-xs text-muted-foreground">{plan.name}</p>
                      </div>
                    </Button>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Sessions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Recent Sessions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              {sessions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto opacity-30 mb-3" />
                  <p>No study sessions recorded yet</p>
                  <p className="text-sm mt-1">Start a timer to track your study time</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sessions.slice(0, 20).map(session => (
                    <div key={session.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-neon-purple/20 flex items-center justify-center">
                          <BookOpen className="h-5 w-5 text-neon-purple" />
                        </div>
                        <div>
                          <p className="font-medium">{session.subject}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(session.completedAt)} at {new Date(session.completedAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-neon-purple">{session.durationMinutes} min</p>
                        {session.notes && <p className="text-xs text-muted-foreground">{session.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent        </Card>
      </div>

      {/* Plan Detail Dialog */}
      <Dialog open={!!currentPlan} onOpenChange={open => !open && setCurrentPlan(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{currentPlan?.name}</DialogTitle>
          </DialogHeader>
          {currentPlan && (
            <div className="space-y-4 py-4 max-h-[60vh] overflow-auto">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">Duration</p>
                  <p className="font-medium">{formatDate(currentPlan.startDate)} - {formatDate(currentPlan.endDate)}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">Daily Goal</p>
                  <p className="font-medium">{currentPlan.dailyGoalMinutes} minutes</p>
                </div>
                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">Progress</p>
                  <p className="font-medium text-neon-purple">{getPlanProgress(currentPlan)}%</p>
                </div>
              </div>
              {currentPlan.schedule && currentPlan.schedule.length > 0 && (
                <div>
                  <h4 className="font-medium mb-3">Schedule</h4>
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-3">
                      {currentPlan.schedule.map(day => (
                        <div key={day.day} className="p-3 rounded-lg border">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">Day {day.day} - {day.date}</span>
                            <span className="text-sm text-muted-foreground">{day.totalMinutes}min</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {day.topics.map((topic, idx) => (
                              <span key={idx} className="px-2 py-1 rounded text-sm bg-muted">
                                {topic.subject}: {topic.topic} ({topic.durationMinutes}min, {topic.activity})
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Sessions Dialog */}
      <Dialog open={showSessionsDialog} onOpenChange={setShowSessionsDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{selectedPlanForSessions?.name} - Sessions</DialogTitle>
          </DialogHeader>
          {selectedPlanForSessions && (
            <div className="space-y-4 py-4 max-h-[60vh] overflow-auto">
              <div className="p-3 rounded-lg bg-muted">
                <p className="text-sm text-muted-foreground">Total Time</p>
                <p className="font-medium">
                  {sessions.filter(s => s.planId === selectedPlanForSessions.id).reduce((sum, s) => sum + s.durationMinutes, 0)} min
                </p>
              </div>
              <div className="space-y-2">
                {sessions.filter(s => s.planId === selectedPlanForSessions.id).slice(0, 50).map(session => (
                  <div key={session.id} className="p-3 rounded-lg border">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{session.subject}</p>
                        <p className="text-sm text-muted-foreground">{formatDate(session.completedAt)}</p>
                      </div>
                      <span className="text-neon-purple font-medium">{session.durationMinutes}min</span>
                    </div>
                    {session.notes && <p className="text-sm text-muted-foreground mt-1">{session.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Plan Dialog */}
      <Dialog open={!!editingPlan} onOpenChange={open => !open && setEditingPlan(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Edit Plan</DialogTitle>
          </DialogHeader>
          {editingPlan && (
            <div className="space-y-4 py-4 max-h-[60vh] overflow-auto">
              <Input
                value={editingPlan.name}
                onChange={(e) => { editingPlan.name = e.target.value; }}
              />
              <Input
                value={editingPlan.subjects.join(', ')}
                onChange={(e) => { editingPlan.subjects = e.target.value.split(',').map(s => s.trim()).filter(Boolean); }}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input type="number" value={editingPlan.dailyGoalMinutes} onChange={(e) => { editingPlan.dailyGoalMinutes = parseInt(e.target.value); }} placeholder="Daily goal (min)" />
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setEditingPlan(null)}>Cancel</Button>
                <Button onClick={() => {
                  fetch(`/api/study-plans/${editingPlan.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(editingPlan),
                  }).then(() => { loadPlans(); setEditingPlan(null); });
                }}>
                  <Check className="h-4 w-4 mr-2" /> Save
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}