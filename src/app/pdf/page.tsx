'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  FileSearch,
  FileText,
  Upload,
  Sparkles,
  Loader2,
  Copy,
  Check,
  Download,
  Trash2,
  Eye,
  Search,
  ClipboardList,
  BookOpen,
  Pen,
  Save,
  Mic,
  MicOff,
} from 'lucide-react';
import { marked } from 'react-markdown';
import { AIService } from '@/lib/ai/service';
import { v4 as uuidv4 } from 'uuid';

interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  content: string;
  createdAt: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export default function PDFPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [notes, setNotes] = useState('');
  const [showNotesDialog, setShowNotesDialog] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const aiService = AIService.getInstance();

  useEffect(() => {
    aiService.initialize();
    loadDocuments();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  async function loadDocuments() {
    try {
      const response = await fetch('/api/documents');
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
      }
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>) {
    const files = Array.from(e.target.files || (e as React.DragEvent<HTMLDivElement>).dataTransfer.files || []);
    const validFiles = files.filter(f =>
      ['application/pdf', 'text/plain', 'text/markdown', 'application/msword',
       'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(f.type)
    );

    for (const file of validFiles) {
      await uploadDocument(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function uploadDocument(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    try {
      setIsLoading(true);
      const response = await fetch('/api/documents', { method: 'POST', body: formData });
      if (response.ok) {
        const doc = await response.json();
        setDocuments(prev => [doc, ...prev]);
        setSelectedDoc(doc);
        setChatMessages([]);
        setAnalysis('');
      }
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(true);
  }

  async function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
  }

  async function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    await handleFileUpload(e);
  }

  async function selectDocument(doc: Document) {
    setSelectedDoc(doc);
    setChatMessages([]);
    setAnalysis('');
  }

  async function handleChatSend() {
    if (!chatInput.trim() || !selectedDoc) return;

    const userMessage: ChatMessage = {
      id: uuidv4(),
      role: 'user',
      content: chatInput,
      timestamp: Date.now(),
    };

    setChatMessages(prev => [...prev, userMessage]);
    setChatInput('');

    const assistantMessage: ChatMessage = {
      id: uuidv4(),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };

    setChatMessages(prev => [...prev, assistantMessage]);
    setIsLoading(true);

    try {
      let fullResponse = '';
      for await (const chunk of aiService.streamChat([
        { role: 'system', content: `You are analyzing this document: ${selectedDoc.name}\n\nContent:\n${selectedDoc.content}` },
        { role: 'user', content: chatInput }
      ])) {
        if (chunk.message?.content) {
          fullResponse += chunk.message.content;
          setChatMessages(prev => prev.map(m =>
            m.id === assistantMessage.id ? { ...m, content: fullResponse } : m
          ));
        }
        if (chunk.done) break;
      }
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => prev.map(m =>
        m.id === assistantMessage.id ? { ...m, content: 'Sorry, I encountered an error.' } : m
      ));
    } finally {
      setIsLoading(false);
    }
  }

  async function analyzeDocument(type: 'summary' | 'keypoints' | 'questions' | 'notes') {
    if (!selectedDoc) return;

    setIsAnalyzing(true);
    try {
      let prompt = '';
      switch (type) {
        case 'summary':
          prompt = 'Provide a comprehensive summary of this document with overview, key points, main arguments, important details, and conclusions.';
          break;
        case 'keypoints':
          prompt = 'Extract the key points from this document as a structured list with categories.';
          break;
        case 'questions':
          prompt = 'Generate 10 study questions based on this document with answers.';
          break;
        case 'notes':
          prompt = 'Create detailed study notes from this document organized by topic with headings, bullet points, and key terms highlighted.';
          break;
      }

      let fullResponse = '';
      for await (const chunk of aiService.streamChat([
        { role: 'system', content: `You are analyzing this document: ${selectedDoc.name}\n\nContent:\n${selectedDoc.content}` },
        { role: 'user', content: prompt }
      ])) {
        if (chunk.message?.content) {
          fullResponse += chunk.message.content;
          if (type === 'notes') setNotes(fullResponse);
          else setAnalysis(fullResponse);
        }
        if (chunk.done) break;
      }
    } catch (error) {
      console.error('Analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function saveNotes() {
    if (!notes.trim() || !selectedDoc) return;
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Notes: ${selectedDoc.name}`,
          content: notes,
          subject: 'Document Analysis',
          sourceDocumentId: selectedDoc.id,
        }),
      });
      if (response.ok) {
        setShowNotesDialog(false);
        alert('Notes saved!');
      }
    } catch (error) {
      console.error('Save notes failed:', error);
    }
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
              setChatInput(prev => prev + `\n[Voice: ${base64}]`);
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

  function formatFileSize(bytes: number) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  return (
    <MainLayout>
      <div className="space-y-6 max-w-7xl">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <FileSearch className="h-8 w-8 text-neon-purple" />
            Document Analysis
          </h1>
          <p className="text-muted-foreground mt-1">Upload and analyze PDFs, documents, and notes with AI</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          {/* Documents Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Documents
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className={cn(
                    'border-2 border-dashed rounded-lg p-6 text-center transition-colors',
                    dragActive && 'border-neon-purple bg-neon-purple/10',
                    isLoading && 'opacity-50'
                  )}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.txt,.md,.doc,.docx"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="pdf-file-input"
                  />
                  <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <p className="text-sm text-muted-foreground mb-2">
                    Drag & drop or click to upload
                  </p>
                  <p className="text-xs text-muted-foreground">
                    PDF, TXT, MD, DOC, DOCX (max 10MB)
                  </p>
                  <Button variant="outline" className="mt-3" onClick={() => fileInputRef.current?.click()}>
                    Browse Files
                  </Button>
                </div>

                {documents.length > 0 && (
                  <ScrollArea className="h-[400px] mt-4">
                    <div className="space-y-2">
                      {documents.map(doc => (
                        <button
                          key={doc.id}
                          onClick={() => selectDocument(doc)}
                          className={cn(
                            'w-full text-left p-3 rounded-lg border transition-colors flex items-start gap-3',
                            selectedDoc?.id === doc.id
                              ? 'border-neon-purple bg-neon-purple/10'
                              : 'hover:bg-accent hover:border-neon-purple/30'
                          )}
                        >
                          <FileText className="h-6 w-6 text-neon-purple flex-shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{doc.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(doc.size)} • {new Date(doc.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); /* delete */ }}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                )}

                {documents.length === 0 && !isLoading && (
                  <div className="text-center py-8 text-muted-foreground mt-4">
                    <FileText className="h-12 w-12 mx-auto opacity-30 mb-3" />
                    <p>No documents uploaded</p>
                    <p className="text-sm mt-1">Upload a document to get started</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-4">
            {selectedDoc ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      {selectedDoc.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="chat" className="w-full">
                      <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="chat">Chat</TabsTrigger>
                        <TabsTrigger value="analysis">Analysis</TabsTrigger>
                        <TabsTrigger value="content">Content</TabsTrigger>
                        <TabsTrigger value="notes">Notes</TabsTrigger>
                      </TabsList>

                      {/* Chat Tab */}
                      <TabsContent value="chat" className="mt-4">
                        <ScrollArea className="h-[400px]">
                          <div className="space-y-4 pb-4">
                            {chatMessages.length === 0 ? (
                              <div className="text-center py-8 text-muted-foreground">
                                <Sparkles className="h-12 w-12 mx-auto opacity-30 mb-3" />
                                <p>Start a conversation about this document</p>
                                <p className="text-sm mt-1">Ask questions, request explanations, or get summaries</p>
                              </div>
                            ) : (
                              chatMessages.map(msg => (
                                <div key={msg.id} className={cn('flex gap-3', msg.role === 'user' ? 'flex-row-reverse' : '')}>
                                  {!msg.role === 'user' && (
                                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-neon-purple to-neon-indigo flex items-center justify-center flex-shrink-0">
                                      <Sparkles className="h-4 w-4 text-white" />
                                    </div>
                                  )}
                                  <div className={cn('max-w-[80%]', msg.role === 'user' ? 'items-end' : 'items-start')}>
                                    <div className={cn(
                                      'rounded-2xl px-4 py-3',
                                      msg.role === 'user'
                                        ? 'bg-gradient-to-br from-neon-purple to-neon-indigo text-white rounded-br-md'
                                        : 'bg-card border border-border rounded-bl-md'
                                    )}>
                                      <div className="prose prose-sm dark:prose-invert max-w-none">
                                        <marked>{msg.content}</marked>
                                      </div>
                                    </div>
                                  </div>
                                  {msg.role === 'user' && (
                                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                                      <span className="text-xs font-medium text-muted-foreground">You</span>
                                    </div>
                                  )}
                                </div>
                              ))
                            )}
                            <div ref={chatEndRef} />
                          </div>
                        </ScrollArea>
                        <div className="flex gap-3 mt-4">
                          <Textarea
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChatSend(); }}}
                            placeholder="Ask about this document..."
                            className="flex-1 min-h-[44px] max-h-48 resize-none"
                            rows={1}
                            disabled={isLoading}
                          />
                          <Button variant="outline" size="icon" className="h-10 w-10" onClick={handleVoiceInput}>
                            {isRecording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                          </Button>
                          <Button
                            variant="neon"
                            size="icon"
                            className="h-10 w-10"
                            onClick={handleChatSend}
                            disabled={isLoading || !chatInput.trim()}
                          >
                            <Sparkles className="h-5 w-5" />
                          </Button>
                        </div>
                      </TabsContent>

                      {/* Analysis Tab */}
                      <TabsContent value="analysis" className="mt-4 space-y-4">
                        <div className="flex flex-wrap gap-3">
                          <Button variant="outline" onClick={() => analyzeDocument('summary')} disabled={isAnalyzing}>
                            <Sparkles className="h-4 w-4 mr-2" /> Summary
                          </Button>
                          <Button variant="outline" onClick={() => analyzeDocument('keypoints')} disabled={isAnalyzing}>
                            <ClipboardList className="h-4 w-4 mr-2" /> Key Points
                          </Button>
                          <Button variant="outline" onClick={() => analyzeDocument('questions')} disabled={isAnalyzing}>
                            <Search className="h-4 w-4 mr-2" /> Study Questions
                          </Button>
                          <Button variant="neon" onClick={() => analyzeDocument('notes')} disabled={isAnalyzing}>
                            <Pen className="h-4 w-4 mr-2" /> Generate Notes
                          </Button>
                        </div>
                        {isAnalyzing && (
                          <div className="flex items-center gap-3 p-4 bg-card border border-border rounded-lg">
                            <Loader2 className="h-5 w-5 text-neon-purple animate-spin" />
                            <span>Analyzing document...</span>
                          </div>
                        )}
                        {analysis && (
                          <div className="prose prose-sm dark:prose-invert max-w-none animate-fade-in">
                            <marked>{analysis}</marked>
                          </div>
                        )}
                      </TabsContent>

                      {/* Content Tab */}
                      <TabsContent value="content" className="mt-4">
                        <ScrollArea className="h-[500px]">
                          <div className="prose prose-sm dark:prose-invert max-w-none p-4">
                            {selectedDoc.content || 'No text content extracted from this document.'}
                          </div>
                        </ScrollArea>
                      </TabsContent>

                      {/* Notes Tab */}
                      <TabsContent value="notes" className="mt-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium">Generated Notes</h3>
                          <Button variant="outline" onClick={() => setShowNotesDialog(true)} disabled={!notes}>
                            <Save className="h-4 w-4 mr-2" /> Save as Note
                          </Button>
                        </div>
                        <Textarea
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Notes will appear here after clicking 'Generate Notes'..."
                          className="min-h-[400px]"
                          rows={20}
                        />
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center h-[500px] text-center">
                  <FileSearch className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <h2 className="text-2xl font-bold mb-2">No Document Selected</h2>
                  <p className="text-muted-foreground max-w-md">
                    Upload a document from the sidebar or select an existing one to start analyzing with AI.
                  </p>
                  <div className="mt-6 flex gap-3">
                    <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                      <Upload className="h-4 w-4 mr-2" /> Upload Document
                    </Button>
                    <Button variant="neon">
                      <Sparkles className="h-4 w-4 mr-2" /> Try Sample Analysis
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Save Notes Dialog */}
      <Dialog open={showNotesDialog} onOpenChange={setShowNotesDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Save as Note</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Edit your notes before saving..."
              className="min-h-[300px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowNotesDialog(false)}>Cancel</Button>
            <Button onClick={saveNotes}>Save Note</Button>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}