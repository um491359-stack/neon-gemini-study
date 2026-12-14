'use client';

import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  SquareLibrary,
  Plus,
  Search,
  Edit,
  Trash2,
  Copy,
  Check,
  Download,
  Upload,
  Sparkles,
  Loader2,
  BookOpen,
  Pen,
  Filter,
  X,
  Tag,
  MoreHorizontal,
} from 'lucide-react';
import { marked } from 'react-markdown';
import { AIService } from '@/lib/ai/service';
import { v4 as uuidv4 } from 'uuid';

interface Note {
  id: string;
  title: string;
  content: string;
  subject?: string;
  tags?: string[];
  createdAt: number;
  updatedAt: number;
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [viewingNote, setViewingNote] = useState<Note | null>(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [generateTopic, setGenerateTopic] = useState('');
  const [generateSource, setGenerateSource] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const aiService = AIService.getInstance();

  useEffect(() => {
    aiService.initialize();
    loadNotes();
    loadSubjects();
  }, []);

  useEffect(() => {
    filterNotes();
  }, [notes, searchQuery, selectedSubject]);

  async function loadNotes() {
    try {
      const response = await fetch('/api/notes');
      if (response.ok) {
        const data = await response.json();
        setNotes(data);
      }
    } catch (error) {
      console.error('Failed to load notes:', error);
    }
  }

  async function loadSubjects() {
    try {
      const response = await fetch('/api/notes/subjects');
      if (response.ok) {
        const data = await response.json();
        setSubjects(data);
      }
    } catch (error) {
      console.error('Failed to load subjects:', error);
    }
  }

  function filterNotes() {
    let result = [...notes];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(n =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.subject?.toLowerCase().includes(q) ||
        n.tags?.some(t => t.toLowerCase().includes(q))
      );
    }
    if (selectedSubject !== 'all') {
      result = result.filter(n => n.subject === selectedSubject);
    }
    setFilteredNotes(result);
  }

  async function handleCreateNote() {
    const title = 'Untitled Note';
    const content = '';
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      });
      if (response.ok) {
        const note = await response.json();
        setNotes(prev => [note, ...prev]);
        setEditingNote(note);
      }
    } catch (error) {
      console.error('Failed to create note:', error);
    }
  }

  async function handleSaveNote(note: Note) {
    try {
      const response = await fetch(`/api/notes/${note.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(note),
      });
      if (response.ok) {
        const saved = await response.json();
        setNotes(prev => prev.map(n => n.id === note.id ? saved : n));
        setEditingNote(null);
        loadSubjects();
      }
    } catch (error) {
      console.error('Failed to save note:', error);
    }
  }

  async function handleDeleteNote(id: string) {
    if (!confirm('Delete this note?')) return;
    try {
      await fetch(`/api/notes/${id}`, { method: 'DELETE' });
      setNotes(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      console.error('Failed to delete note:', error);
    }
  }

  async function handleGenerateNotes() {
    if (!generateTopic.trim()) return;
    setIsGenerating(true);
    try {
      let fullResponse = '';
      for await (const chunk of aiService.streamChat([
        { role: 'system', content: 'Create comprehensive study notes on the given topic. Use clear headings, bullet points, key terms, examples, and summaries.' },
        { role: 'user', content: `Topic: ${generateTopic}\n\n${generateSource ? `Source material:\n${generateSource}` : ''}` }
      ])) {
        if (chunk.message?.content) {
          fullResponse += chunk.message.content;
        }
        if (chunk.done) break;
      }

      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Notes: ${generateTopic}`,
          content: fullResponse,
          subject: generateTopic.split(' ')[0],
        }),
      });
      if (response.ok) {
        const note = await response.json();
        setNotes(prev => [note, ...prev]);
        setGenerateTopic('');
        setGenerateSource('');
        setShowGenerateDialog(false);
      }
    } catch (error) {
      console.error('Generate notes failed:', error);
    } finally {
      setIsGenerating(false);
    }
  }

  function formatDate(date: number) {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  return (
    <MainLayout>
      <div className="space-y-6 max-w-7xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <SquareLibrary className="h-8 w-8 text-neon-purple" />
              Smart Notes
            </h1>
            <p className="text-muted-foreground mt-1">Create, organize, and enhance your study notes with AI</p>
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
                  <DialogTitle>Generate Notes with AI</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Input
                    value={generateTopic}
                    onChange={(e) => setGenerateTopic(e.target.value)}
                    placeholder="Topic (e.g., 'Photosynthesis', 'World War II', 'Calculus derivatives')"
                  />
                  <Textarea
                    value={generateSource}
                    onChange={(e) => setGenerateSource(e.target.value)}
                    placeholder="Optional: Paste source material, textbook excerpt, or lecture notes..."
                    className="min-h-[150px]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>Cancel</Button>
                  <Button onClick={handleGenerateNotes} disabled={isGenerating || !generateTopic.trim()}>
                    {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <> <Sparkles className="h-4 w-4 mr-2" /> Generate Notes</> }
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            <Button variant="neon" onClick={handleCreateNote}>
              <Plus className="h-4 w-4 mr-2" /> New Note
            </Button>
          </div>
        </div>

        {/* Search and Filter */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedSubject} onValueChange={setSelectedSubject} className="w-[180px]">
                <SelectTrigger>
                  <SelectValue placeholder="All Subjects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subjects</SelectItem>
                  {subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground self-center">
                {filteredNotes.length} of {notes.length} notes
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Notes Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredNotes.length === 0 ? (
            <div className="col-span-full text-center py-16">
              <SquareLibrary className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
              <h2 className="text-xl font-bold mb-2">No notes found</h2>
              <p className="text-muted-foreground mb-6">{notes.length === 0 ? 'Create your first note to get started' : 'Try adjusting your search or filter'}</p>
              <Button variant="neon" onClick={handleCreateNote}>
                <Plus className="h-4 w-4 mr-2" /> Create Note
              </Button>
            </div>
          ) : (
            filteredNotes.map(note => (
              <Card key={note.id} className="hover:border-neon-purple/30 transition-colors flex flex-col">
                <CardContent className="p-4 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-lg truncate flex-1">{note.title || 'Untitled'}</h3>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditingNote(note)}>
                          <Edit className="h-4 w-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setViewingNote(note)}>
                          <BookOpen className="h-4 w-4 mr-2" /> View
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => navigator.clipboard.writeText(note.content)}>
                          <Copy className="h-4 w-4 mr-2" /> Copy Content
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onSelect={() => handleDeleteNote(note.id)}>
                          <Trash2 className="h-4 w-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  {note.subject && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-neon-purple/20 text-neon-purple mb-2">
                      <Tag className="h-3 w-3" /> {note.subject}
                    </span>
                  )}
                  {note.tags && note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {note.tags.slice(0, 3).map(tag => (
                        <span key={tag} className="px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground">
                          #{tag}
                        </span>
                      ))}
                      {note.tags.length > 3 && (
                        <span className="px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground">
                          +{note.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{note.content.slice(0, 200)}</p>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t text-xs text-muted-foreground">
                    <span>Updated {formatDate(note.updatedAt)}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingNote(note)}>
                      <Pen className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingNote} onOpenChange={open => !open && setEditingNote(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{editingNote?.title || 'New Note'}</DialogTitle>
          </DialogHeader>
          {editingNote && (
            <div className="space-y-4 py-4">
              <Input
                value={editingNote.title}
                onChange={(e) => { editingNote.title = e.target.value; }}
                placeholder="Note title"
              />
              <Select value={editingNote.subject || ''} onValueChange={v => { editingNote.subject = v; }}>
                <SelectTrigger>
                  <SelectValue placeholder="Subject (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Textarea
                value={editingNote.content}
                onChange={(e) => { editingNote.content = e.target.value; }}
                placeholder="Write your notes here... Markdown supported"
                className="min-h-[400px]"
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingNote(null)}>Cancel</Button>
                <Button onClick={() => handleSaveNote(editingNote)}>
                  <Check className="h-4 w-4 mr-2" /> Save
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={!!viewingNote} onOpenChange={open => !open && setViewingNote(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{viewingNote?.title || 'Untitled'}</DialogTitle>
          </DialogHeader>
          {viewingNote && (
            <div className="space-y-4 py-4 max-h-[60vh] overflow-auto">
              {viewingNote.subject && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-neon-purple/20 text-neon-purple">
                  <Tag className="h-3 w-3" /> {viewingNote.subject}
                </span>
              )}
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <marked>{viewingNote.content}</marked>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setViewingNote(null)}>Close</Button>
                <Button onClick={() => { setEditingNote(viewingNote); setViewingNote(null); }}>
                  <Edit className="h-4 w-4 mr-2" /> Edit
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}