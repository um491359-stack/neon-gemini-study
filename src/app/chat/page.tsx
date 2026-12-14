'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
  Send,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Copy,
  Check,
  Loader2,
  Sparkles,
  Trash2,
  Edit,
  Search,
  ChevronDown,
  ChevronUp,
  FileText,
  Image,
  Code,
  Brain,
  GraduationCap,
  HelpCircle,
  SquareLibrary,
  Target,
  Mic2,
  Settings,
  ArrowUpRight,
  RotateCcw,
  Flag,
  Bookmark,
} from 'lucide-react';
import { marked } from 'react-markdown';
import { AIService, STUDY_MODES, getStudyMode } from '@/lib/ai/service';
import { createConversation, createMessage, getConversations } from '@/lib/db/service';
import { v4 as uuidv4 } from 'uuid';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  metadata?: any;
}

interface Conversation {
  id: string;
  title: string;
  model?: string;
  createdAt: number;
  updatedAt: number;
}

const MARKDOWN_COMPONENTS = {
  code: ({ children, className }: any) => {
    const language = className?.replace('language-', '') || '';
    return (
      <div className="relative group my-2">
        <div className="flex items-center justify-between px-3 py-1.5 bg-muted/50 border-b border-border text-xs text-muted-foreground">
          <span>{language || 'code'}</span>
          <CopyCodeButton code={String(children)} />
        </div>
        <pre className="bg-muted p-4 overflow-x-auto rounded-b-lg"><code className={cn('font-mono text-sm', className)}>{children}</code></pre>
      </div>
    );
  },
  pre: ({ children }: any) => children,
};

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button variant="ghost" size="icon" className="h-6 w-6 p-0" onClick={copy} aria-label="Copy code">
      {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
    </Button>
  );
}

function MessageBubble({ message, onCopy }: { message: Message; onCopy: (content: string) => void }) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopy(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn('flex gap-3 animate-fade-in', isUser ? 'flex-row-reverse' : '')}>
      {!isUser && (
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-neon-purple to-neon-indigo flex items-center justify-center flex-shrink-0">
          <Sparkles className="h-5 w-5 text-white" />
        </div>
      )}
      <div className={cn('max-w-[80%] flex flex-col', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'relative rounded-2xl px-4 py-3',
            isUser
              ? 'bg-gradient-to-br from-neon-purple to-neon-indigo text-white rounded-br-md'
              : 'bg-card border border-border rounded-bl-md'
          )}
        >
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <marked components={MARKDOWN_COMPONENTS}>{message.content}</marked>
          </div>
          {message.isStreaming && <span className="absolute bottom-1 right-2 text-xs text-muted-foreground animate-pulse">●</span>}
        </div>
        <div className="flex items-center gap-2 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleCopy} aria-label="Copy message">
                {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Copy</TooltipContent>
          </Tooltip>
          {message.role === 'assistant' && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Regenerate">
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Regenerate</TooltipContent>
            </Tooltip>
          )}
          <span className="text-xs text-muted-foreground">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
      {isUser && (
        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-medium text-muted-foreground">You</span>
        </div>
      )}
    </div>
  );
}

function StudyModeSelector({ currentMode, onChange }: { currentMode: string; onChange: (mode: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 h-9 px-3">
          <Brain className="h-4 w-4" />
          <span>{getStudyMode(currentMode)?.name || 'AI Tutor'}</span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Study Modes</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {STUDY_MODES.map((mode) => (
          <DropdownMenuItem
            key={mode.id}
            onSelect={() => onChange(mode.id)}
            className={cn('flex items-center gap-2', currentMode === mode.id && 'bg-accent')}
          >
            {mode.icon === 'GraduationCap' && <GraduationCap className="h-4 w-4" />}
            {mode.icon === 'FileText' && <FileText className="h-4 w-4" />}
            {mode.icon === 'BookOpen' && <BookOpen className="h-4 w-4" />}
            {mode.icon === 'NotebookPen' && <SquareLibrary className="h-4 w-4" />}
            {mode.icon === 'HelpCircle' && <HelpCircle className="h-4 w-4" />}
            {mode.icon === 'SquareLibrary' && <SquareLibrary className="h-4 w-4" />}
            {mode.icon === 'Target' && <Target className="h-4 w-4" />}
            {mode.icon === 'Mic2' && <Mic2 className="h-4 w-4" />}
            <span>{mode.name}</span>
            {currentMode === mode.id && <Check className="h-4 w-4 text-neon-purple ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [studyMode, setStudyMode] = useState('tutor');
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [newChatTitle, setNewChatTitle] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const aiService = AIService.getInstance();

  // Initialize AI service
  useEffect(() => {
    aiService.initialize();
    loadConversations();
  }, []);

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  async function loadConversations() {
    try {
      const data = await getConversations();
      setConversations(data);
      if (data.length > 0 && !currentConversationId) {
        await loadConversation(data[0].id);
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  }

  async function loadConversation(id: string) {
    try {
      const response = await fetch(`/api/conversations/${id}/messages`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data.map((m: any) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: m.createdAt,
          metadata: m.metadata ? JSON.parse(m.metadata) : undefined,
        })));
        setCurrentConversationId(id);
      }
    } catch (error) {
      console.error('Failed to load conversation:', error);
    }
  }

  async function handleNewConversation() {
    if (!newChatTitle.trim()) return;
    try {
      const conv = await createConversation(newChatTitle.trim());
      setConversations([conv, ...conversations]);
      setCurrentConversationId(conv.id);
      setMessages([]);
      setNewChatTitle('');
      setShowNewChatDialog(false);
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  }

  async function handleSendMessage() {
    if (!input.trim() && attachments.length === 0) return;
    if (!currentConversationId) {
      // Create new conversation
      const title = input.slice(0, 50) || 'New Conversation';
      const conv = await createConversation(title);
      setConversations([conv, ...conversations]);
      setCurrentConversationId(conv.id);
    }

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: input,
      timestamp: Date.now(),
      metadata: attachments.length > 0 ? { attachments: attachments.map(f => f.name) } : undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    await createMessage(currentConversationId!, 'user', input, userMessage.metadata);
    setInput('');
    setAttachments([]);

    // Set study mode
    aiService.setStudyMode(studyMode);

    // Get AI response
    setIsLoading(true);
    const assistantMessage: Message = {
      id: uuidv4(),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isStreaming: true,
    };

    setMessages(prev => [...prev, assistantMessage]);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      history.push({ role: 'user', content: input });

      let fullResponse = '';
      for await (const chunk of aiService.streamChat(history)) {
        if (chunk.message?.content) {
          fullResponse += chunk.message.content;
          setMessages(prev => prev.map(m =>
            m.id === assistantMessage.id ? { ...m, content: fullResponse } : m
          ));
        }
        if (chunk.done) break;
      }

      // Save assistant message
      await createMessage(currentConversationId!, 'assistant', fullResponse);
      setMessages(prev => prev.map(m =>
        m.id === assistantMessage.id ? { ...m, content: fullResponse, isStreaming: false } : m
      ));

      // Update conversation title if it's the first message
      if (messages.length === 0) {
        const newTitle = input.slice(0, 50);
        // Update conversation title via API
        fetch(`/api/conversations/${currentConversationId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: newTitle }),
        });
        setConversations(prev => prev.map(c =>
          c.id === currentConversationId ? { ...c, title: newTitle } : c
        ));
      }
    } catch (error) {
      console.error('AI response error:', error);
      setMessages(prev => prev.map(m =>
        m.id === assistantMessage.id
          ? { ...m, content: 'Sorry, I encountered an error. Please try again.', isStreaming: false }
          : m
      ));
    } finally {
      setIsLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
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
            if (e.data.size > 0) {
              setAudioChunks(prev => [...prev, e.data]);
            }
          };

          recorder.onstop = async () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            // Convert to base64 and send as attachment
            const reader = new FileReader();
            reader.onloadend = () => {
              const base64 = reader.result as string;
              setInput(prev => prev + `\n[Voice message: ${base64}]`);
            };
            reader.readAsDataURL(audioBlob);
            stream.getTracks().forEach(track => track.stop());
          };

          recorder.start();
          setIsRecording(true);
        })
        .catch(err => {
          console.error('Microphone access denied:', err);
        });
    }
  }

  return (
    <MainLayout>
      <div className="h-[calc(100vh-4rem)] flex flex-col">
        {/* Chat Header */}
        <div className="flex items-center justify-between border-b bg-card/50 p-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold">AI Chat</h1>
            <StudyModeSelector currentMode={studyMode} onChange={setStudyMode} />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setShowNewChatDialog(true)}>
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Conversations Sidebar (Mobile) */}
        <div className="lg:hidden border-b">
          <ScrollArea className="h-40">
            <div className="flex gap-2 p-4 overflow-x-auto">
              {conversations.map(conv => (
                <button
                  key={conv.id}
                  onClick={() => loadConversation(conv.id)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                    currentConversationId === conv.id
                      ? 'bg-neon-purple/20 text-neon-purple'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  <MessageSquare className="h-4 w-4 flex-shrink-0" />
                  <span>{conv.title}</span>
                </button>
              ))}
              <button
                onClick={() => setShowNewChatDialog(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Plus className="h-4 w-4" />
                <span>New Chat</span>
              </button>
            </div>
          </ScrollArea>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-hidden relative">
          <ScrollArea className="h-full pr-4">
            <div className="p-4 space-y-6 pb-20">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                  <div className="h-16 w-16 rounded-full bg-gradient-to-br from-neon-purple/20 to-neon-indigo/20 flex items-center justify-center mb-6">
                    <Sparkles className="h-8 w-8 text-neon-purple" />
                  </div>
                  <h2 className="text-2xl font-bold mb-2">How can I help you study today?</h2>
                  <p className="max-w-md mb-8">
                    Choose a study mode from the dropdown above, then ask me anything — from homework help to exam preparation.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {STUDY_MODES.slice(0, 4).map(mode => (
                      <Button
                        key={mode.id}
                        variant="outline"
                        size="sm"
                        onClick={() => { setStudyMode(mode.id); setInput(mode.systemPrompt.split('\n')[0]); textareaRef.current?.focus(); }}
                        className="h-auto py-2"
                      >
                        {mode.name}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map(message => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    onCopy={(content) => navigator.clipboard.writeText(content)}
                  />
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Typing indicator */}
          {isLoading && (
            <div className="absolute bottom-20 left-4 right-4 flex justify-start">
              <div className="bg-card border border-border rounded-2xl px-4 py-3 flex items-center gap-2 animate-pulse">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-neon-purple to-neon-indigo flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <div className="flex gap-1">
                  <div className="h-2 w-2 rounded-full bg-neon-purple animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="h-2 w-2 rounded-full bg-neon-indigo animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="h-2 w-2 rounded-full bg-neon-blue animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t bg-card/50 p-4">
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {attachments.map((file, i) => (
                <span key={i} className="flex items-center gap-1 px-2 py-1 bg-accent rounded-full text-sm">
                  <FileText className="h-3 w-3" />
                  {file.name}
                  <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="ml-1">
                    <span className="text-xs">×</span>
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex items-end gap-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" className="h-10 w-10" onClick={() => document.getElementById('file-input')?.click()}>
                  <Paperclip className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">Attach file</TooltipContent>
            </Tooltip>
            <input
              id="file-input"
              type="file"
              multiple
              accept=".pdf,.txt,.md,.doc,.docx,.jpg,.jpeg,.png,.webp"
              onChange={handleFileUpload}
              className="hidden"
            />
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything..."
              className="flex-1 min-h-[44px] max-h-48 resize-none"
              rows={1}
              disabled={isLoading}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={isRecording ? 'neon' : 'outline'}
                  size="icon"
                  className="h-10 w-10"
                  onClick={handleVoiceInput}
                  disabled={isLoading}
                >
                  {isRecording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">{isRecording ? 'Stop recording' : 'Voice input'}</TooltipContent>
            </Tooltip>
            <Button
              variant="neon"
              size="icon"
              className="h-10 w-10"
              onClick={handleSendMessage}
              disabled={isLoading || (!input.trim() && attachments.length === 0)}
            >
              <Send className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* New Chat Dialog */}
        <Dialog open={showNewChatDialog} onOpenChange={setShowNewChatDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Conversation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                value={newChatTitle}
                onChange={(e) => setNewChatTitle(e.target.value)}
                placeholder="Conversation title (optional)"
                autoFocus
              />
              <StudyModeSelector currentMode={studyMode} onChange={setStudyMode} />
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setShowNewChatDialog(false)}>Cancel</Button>
              <Button onClick={handleNewConversation} disabled={isLoading}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}