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
  HelpCircle,
  Plus,
  Play,
  Loader2,
  Sparkles,
  CheckCircle,
  XCircle,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Download,
  Edit,
  Trash2,
  ClipboardList,
  Brain,
  FileText,
  Award,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AIService } from '@/lib/ai/service';
import { v4 as uuidv4 } from 'uuid';

interface Question {
  type: 'multiple_choice' | 'true_false' | 'short_answer';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

interface Quiz {
  id: string;
  title: string;
  description?: string;
  subject?: string;
  questions: Question[];
  createdAt: number;
}

interface QuizAttempt {
  id: string;
  quizId: string;
  answers: (string | null)[];
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  completedAt: number;
}

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

export default function QuizPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [currentQuiz, setCurrentQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateTopic, setGenerateTopic] = useState('');
  const [generateDifficulty, setGenerateDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [generateCount, setGenerateCount] = useState(10);
  const [generateSource, setGenerateSource] = useState('');
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);

  const aiService = AIService.getInstance();

  useEffect(() => {
    aiService.initialize();
    loadQuizzes();
    loadAttempts();
  }, []);

  async function loadQuizzes() {
    try {
      const response = await fetch('/api/quizzes');
      if (response.ok) {
        const data = await response.json();
        setQuizzes(data);
      }
    } catch (error) {
      console.error('Failed to load quizzes:', error);
    }
  }

  async function loadAttempts() {
    try {
      const response = await fetch('/api/quiz-attempts');
      if (response.ok) {
        const data = await response.json();
        setAttempts(data);
      }
    } catch (error) {
      console.error('Failed to load attempts:', error);
    }
  }

  async function handleGenerateQuiz() {
    if (!generateTopic.trim()) return;
    setIsGenerating(true);
    try {
      let fullResponse = '';
      for await (const chunk of (aiService as any).generateQuiz(
        generateTopic,
        generateCount,
        generateDifficulty,
        generateSource
      )) {
        if (chunk.message?.content) {
          fullResponse += chunk.message.content;
        }
        if (chunk.done) break;
      }

      let questions: Question[] = [];
      try {
        const jsonMatch = fullResponse.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          questions = JSON.parse(jsonMatch[0]);
        }
      } catch {
        // Fallback: create basic questions
      }

      if (questions.length === 0) {
        questions = [{
          type: 'short_answer',
          question: `Explain the key concepts of ${generateTopic}`,
          correctAnswer: 'See AI response above',
          explanation: 'This is a generated question based on your topic.',
        }];
      }

      const response = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Quiz: ${generateTopic}`,
          description: `Generated quiz on ${generateTopic} (${generateDifficulty})`,
          subject: generateTopic.split(' ')[0],
          questions,
        }),
      });
      if (response.ok) {
        const quiz = await response.json();
        setQuizzes(prev => [quiz, ...prev]);
        setGenerateTopic('');
        setGenerateSource('');
        setShowGenerateDialog(false);
        setSelectedQuizId(quiz.id);
        startQuiz(quiz);
      }
    } catch (error) {
      console.error('Generate quiz failed:', error);
    } finally {
      setIsGenerating(false);
    }
  }

  function startQuiz(quiz: Quiz) {
    setCurrentQuiz(quiz);
    setCurrentQuestionIndex(0);
    setAnswers(new Array(quiz.questions.length).fill(null));
    setShowResults(false);
  }

  function selectAnswer(answer: string) {
    if (showResults) return;
    setAnswers(prev => {
      const next = [...prev];
      next[currentQuestionIndex] = answer;
      return next;
    });
  }

  function nextQuestion() {
    if (currentQuiz && currentQuestionIndex < currentQuiz.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  }

  function prevQuestion() {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  }

  function submitQuiz() {
    if (!currentQuiz) return;
    let correct = 0;
    currentQuiz.questions.forEach((q, i) => {
      if (answers[i] === q.correctAnswer) correct++;
    });
    const score = Math.round((correct / currentQuiz.questions.length) * 100);

    const attempt: QuizAttempt = {
      id: uuidv4(),
      quizId: currentQuiz.id,
      answers,
      score,
      totalQuestions: currentQuiz.questions.length,
      correctAnswers: correct,
      completedAt: Date.now(),
    };

    setAttempts(prev => [attempt, ...prev]);
    fetch('/api/quiz-attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(attempt),
    }).catch(console.error);

    setShowResults(true);
  }

  function getQuestionIcon(type: string) {
    switch (type) {
      case 'multiple_choice': return ClipboardList;
      case 'true_false': return Award;
      default: return FileText;
    }
  }

  function getProgress() {
    if (!currentQuiz) return 0;
    return Math.round(((currentQuestionIndex + 1) / currentQuiz.questions.length) * 100);
  }

  return (
    <MainLayout>
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <HelpCircle className="h-8 w-8 text-neon-purple" />
              Quiz Generator
            </h1>
            <p className="text-muted-foreground mt-1">Create and take practice quizzes on any topic</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="neon">
                <Plus className="h-4 w-4 mr-2" /> Create Quiz
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Generate Quiz with AI</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <Input
                  value={generateTopic}
                  onChange={(e) => setGenerateTopic(e.target.value)}
                  placeholder="Topic (e.g., 'Cell Biology', 'Calculus', 'World History')"
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Difficulty</label>
                    <Select value={generateDifficulty} onValueChange={setGenerateDifficulty}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select difficulty" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Number of Questions</label>
                    <Input
                      type="number"
                      min={5}
                      max={50}
                      value={generateCount}
                      onChange={(e) => setGenerateCount(parseInt(e.target.value))}
                    />
                  </div>
                </div>
                <Textarea
                  value={generateSource}
                  onChange={(e) => setGenerateSource(e.target.value)}
                  placeholder="Optional: Paste source material or notes to base questions on..."
                  className="min-h-[150px]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>Cancel</Button>
                <Button onClick={handleGenerateQuiz} disabled={isGenerating || !generateTopic.trim()}>
                  {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <> <Sparkles className="h-4 w-4 mr-2" /> Generate Quiz</> }
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Quiz List */}
        {quizzes.length > 0 && !currentQuiz && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5" />
                Your Quizzes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                <div className="space-y-3">
                  {quizzes.slice(0, 10).map(quiz => (
                    <button
                      key={quiz.id}
                      onClick={() => startQuiz(quiz)}
                      className={cn(
                        'w-full text-left p-4 rounded-lg border transition-colors flex items-center justify-between',
                        selectedQuizId === quiz.id ? 'border-neon-purple bg-neon-purple/10' : 'hover:bg-accent'
                      )}
                    >
                      <div className="flex-1">
                        <p className="font-medium">{quiz.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {quiz.questions.length} questions • {quiz.subject || 'General'}
                        </p>
                      </div>
                      <Play className="h-5 w-5 text-neon-purple" />
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </CardContent          </Card>
        )}

        {/* Active Quiz */}
        {currentQuiz && (
          <Card className="animate-fade-in">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{currentQuiz.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    Question {currentQuestionIndex + 1} of {currentQuiz.questions.length}
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setCurrentQuiz(null); setSelectedQuizId(null); }}>
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </div>
              <Progress value={getProgress()} className="h-2 mt-4" />
            </CardHeader>
            <CardContent>
              {showResults ? (
                <div className="space-y-6">
                  <div className="text-center py-8">
                    <div className={cn(
                      'inline-flex items-center justify-center w-24 h-24 rounded-full mb-4',
                      score >= 70 ? 'bg-green-500/20 text-green-500' : score >= 40 ? 'bg-yellow-500/20 text-yellow-500' : 'bg-red-500/20 text-red-500'
                    )}>
                      <span className="text-3xl font-bold">{score}%</span>
                    </div>
                    <h3 className="text-2xl font-bold mb-2">
                      {score >= 70 ? 'Excellent!' : score >= 40 ? 'Good effort!' : 'Keep studying!'}
                    </h3>
                    <p className="text-muted-foreground">
                      You got {correctAnswers} out of {currentQuiz.questions.length} correct
                    </p>
                  </div>

                  <div className="space-y-4">
                    {currentQuiz.questions.map((q, i) => {
                      const userAnswer = answers[i];
                      const isCorrect = userAnswer === q.correctAnswer;
                      const QuestionIcon = getQuestionIcon(q.type);
                      return (
                        <div key={i} className={cn('p-4 rounded-lg border', isCorrect ? 'border-green-500/30 bg-green-500/10' : 'border-red-500/30 bg-red-500/10')}>
                          <div className="flex items-start gap-3">
                            <QuestionIcon className={cn('h-5 w-5 flex-shrink-0 mt-0.5', isCorrect ? 'text-green-500' : 'text-red-500')} />
                            <div className="flex-1">
                              <p className="font-medium mb-2">Q{i + 1}. {q.question}</p>
                              <div className="space-y-1 text-sm">
                                <p className={cn(isCorrect ? 'text-green-500' : 'text-red-500')}>
                                  {isCorrect ? '✓ Correct' : '✗ Incorrect'}
                                  {userAnswer && ` - Your answer: ${userAnswer}`}
                                </p>
                                <p className="text-muted-foreground">Correct: {q.correctAnswer}</p>
                                <p className="text-muted-foreground italic">{q.explanation}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-center gap-3 pt-4 border-t">
                    <Button variant="outline" onClick={() => { setCurrentQuiz(null); setShowResults(false); }}>
                      <ArrowLeft className="h-4 w-4 mr-2" /> Back to Quizzes
                    </Button>
                    <Button variant="neon" onClick={() => startQuiz(currentQuiz!)}>
                      <RefreshCw className="h-4 w-4 mr-2" /> Retry Quiz
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {currentQuiz.questions.map((q, i) => i === currentQuestionIndex && (
                    <div key={i} className="animate-slide-up space-y-4">
                      <div className="flex items-center gap-2 mb-4">
                        <span className="px-2 py-1 rounded text-xs bg-neon-purple/20 text-neon-purple">
                          {q.type.replace('_', ' ').toUpperCase()}
                        </span>
                        {q.type === 'multiple_choice' && q.options && (
                          <span className="px-2 py-1 rounded text-xs bg-muted text-muted-foreground">
                            {q.options.length} options
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-medium mb-6">Q{i + 1}. {q.question}</h3>

                      {q.type === 'multiple_choice' && q.options && (
                        <div className="space-y-3">
                          {q.options.map((opt, optIdx) => (
                            <button
                              key={optIdx}
                              onClick={() => selectAnswer(opt)}
                              className={cn(
                                'w-full text-left p-4 rounded-lg border transition-all',
                                answers[i] === opt
                                  ? 'border-neon-purple bg-neon-purple/10'
                                  : 'hover:border-neon-purple/50 hover:bg-accent'
                              )}
                            >
                              <span className="font-mono text-lg mr-3">{String.fromCharCode(65 + optIdx)}.</span>
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}

                      {q.type === 'true_false' && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {['True', 'False'].map(opt => (
                            <button
                              key={opt}
                              onClick={() => selectAnswer(opt)}
                              className={cn(
                                'w-full p-4 rounded-lg border transition-all text-lg font-medium',
                                answers[i] === opt
                                  ? 'border-neon-purple bg-neon-purple/10'
                                  : 'hover:border-neon-purple/50 hover:bg-accent'
                              )}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}

                      {q.type === 'short_answer' && (
                        <Textarea
                          value={answers[i] || ''}
                          onChange={(e) => selectAnswer(e.target.value)}
                          placeholder="Type your answer here..."
                          className="min-h-[100px]"
                        />
                      )}

                      <div className="flex justify-between pt-4 border-t">
                        <Button
                          variant="outline"
                          onClick={prevQuestion}
                          disabled={currentQuestionIndex === 0}
                        >
                          <ArrowLeft className="h-4 w-4 mr-2" /> Previous
                        </Button>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>{currentQuestionIndex + 1} / {currentQuiz.questions.length}</span>
                        </div>
                        {currentQuestionIndex === currentQuiz.questions.length - 1 ? (
                          <Button variant="neon" onClick={submitQuiz} disabled={answers[currentQuestionIndex] === null}>
                            Submit Quiz
                            <Award className="h-4 w-4 ml-2" />
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            onClick={nextQuestion}
                            disabled={answers[currentQuestionIndex] === null}
                          >
                            Next <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </CardContent          </Card>
        )}

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-4">
          <Card>
            <CardContent className="p-6 text-center">
              <Award className="h-10 w-10 mx-auto text-neon-purple mb-2" />
              <p className="text-3xl font-bold">
                {attempts.reduce((sum, a) => sum + a.correctAnswers, 0)}
              </p>
              <p className="text-sm text-muted-foreground">Total Correct</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <ClipboardList className="h-10 w-10 mx-auto text-neon-indigo mb-2" />
              <p className="text-3xl font-bold">{quizzes.length}</p>
              <p className="text-sm text-muted-foreground">Quizzes Created</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <Brain className="h-10 w-10 mx-auto text-neon-blue mb-2" />
              <p className="text-3xl font-bold">{attempts.length}</p>
              <p className="text-sm text-muted-foreground">Attempts</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <Award className="h-10 w-10 mx-auto text-neon-cyan mb-2" />
              <p className="text-3xl font-bold">
                {attempts.length > 0
                  ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length)
                  : 0}%
              </p>
              <p className="text-sm text-muted-foreground">Avg Score</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}