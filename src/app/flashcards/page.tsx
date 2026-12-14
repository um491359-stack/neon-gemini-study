'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  SquareLibrary,
  Plus,
  Loader2,
  Sparkles,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Edit,
  Trash2,
  Download,
  Upload,
  Brain,
  Eye,
  BookOpen,
  Pen,
  Shuffle,
  RefreshCw,
} from 'lucide-react';
import { AIService } from '@/lib/ai/service';
import { v4 as uuidv4 } from 'uuid';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  isLearned: boolean;
  reviewCount: number;
  lastReviewedAt?: number;
}

interface FlashcardCollection {
  id: string;
  name: string;
  description?: string;
  subject?: string;
  cards: Flashcard[];
  createdAt: number;
  updatedAt: number;
}

export default function FlashcardsPage() {
  const [collections, setCollections] = useState<FlashcardCollection[]>([]);
  const [currentCollection, setCurrentCollection] = useState<FlashcardCollection | null>(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showOnlyUnlearned, setShowOnlyUnlearned] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateTopic, setGenerateTopic] = useState('');
  const [generateCount, setGenerateCount] = useState(20);
  const [generateSource, setGenerateSource] = useState('');
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [editingCollection, setEditingCollection] = useState<FlashcardCollection | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionSubject, setNewCollectionSubject] = useState('');

  const cardRef = useRef<HTMLDivElement>(null);
  const aiService = AIService.getInstance();

  useEffect(() => {
    aiService.initialize();
    loadCollections();
  }, []);

  async function loadCollections() {
    try {
      const response = await fetch('/api/flashcards');
      if (response.ok) {
        const data = await response.json();
        setCollections(data);
      }
    } catch (error) {
      console.error('Failed to load collections:', error);
    }
  }

  function getFilteredCards() {
    if (!currentCollection) return [];
    return showOnlyUnlearned
      ? currentCollection.cards.filter(c => !c.isLearned)
      : currentCollection.cards;
  }

  function getCurrentCard() {
    const cards = getFilteredCards();
    if (cards.length === 0) return null;
    return cards[currentCardIndex % cards.length];
  }

  async function handleGenerateFlashcards() {
    if (!generateTopic.trim()) return;
    setIsGenerating(true);
    try {
      let fullResponse = '';
      for await (const chunk of (aiService as any).generateFlashcards(
        generateTopic,
        generateCount,
        generateSource
      )) {
        if (chunk.message?.content) {
          fullResponse += chunk.message.content;
        }
        if (chunk.done) break;
      }

      let flashcards: { front: string; back: string }[] = [];
      try {
        const jsonMatch = fullResponse.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          flashcards = JSON.parse(jsonMatch[0]);
        }
      } catch {
        // Fallback
      }

      if (flashcards.length === 0) {
        flashcards = [{
          front: `What is ${generateTopic}?`,
          back: 'See AI response above for explanation.',
        }];
      }

      const cards: Flashcard[] = flashcards.map(f => ({
        id: uuidv4(),
        front: f.front,
        back: f.back,
        isLearned: false,
        reviewCount: 0,
      }));

      const response = await fetch('/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Flashcards: ${generateTopic}`,
          description: `Generated flashcards on ${generateTopic}`,
          subject: generateTopic.split(' ')[0],
          cards,
        }),
      });
      if (response.ok) {
        const collection = await response.json();
        setCollections(prev => [collection, ...prev]);
        setCurrentCollection(collection);
        setCurrentCardIndex(0);
        setIsFlipped(false);
        setGenerateTopic('');
        setGenerateSource('');
        setShowGenerateDialog(false);
      }
    } catch (error) {
      console.error('Generate flashcards failed:', error);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleCreateCollection() {
    if (!newCollectionName.trim()) return;
    try {
      const response = await fetch('/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCollectionName,
          subject: newCollectionSubject || undefined,
          cards: [],
        }),
      });
      if (response.ok) {
        const collection = await response.json();
        setCollections(prev => [collection, ...prev]);
        setCurrentCollection(collection);
        setNewCollectionName('');
        setNewCollectionSubject('');
        setShowCreateDialog(false);
      }
    } catch (error) {
      console.error('Create collection failed:', error);
    }
  }

  function flipCard() {
    setIsFlipped(prev => !prev);
  }

  function nextCard() {
    const cards = getFilteredCards();
    if (cards.length > 1) {
      setCurrentCardIndex(prev => (prev + 1) % cards.length);
      setIsFlipped(false);
    }
  }

  function prevCard() {
    const cards = getFilteredCards();
    if (cards.length > 1) {
      setCurrentCardIndex(prev => (prev - 1 + cards.length) % cards.length);
      setIsFlipped(false);
    }
  }

  function markLearned(learned: boolean) {
    const card = getCurrentCard();
    if (!card || !currentCollection) return;

    const updatedCards = currentCollection.cards.map(c =>
      c.id === card.id ? { ...c, isLearned: learned, reviewCount: c.reviewCount + 1, lastReviewedAt: Date.now() } : c
    );

    const updatedCollection = { ...currentCollection, cards: updatedCards };
    setCurrentCollection(updatedCollection);
    setCollections(prev => prev.map(c => c.id === currentCollection.id ? updatedCollection : c));

    fetch(`/api/flashcards/${currentCollection.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cards: updatedCards }),
    }).catch(console.error);

    // Auto-advance if marking as learned
    if (learned && !showOnlyUnlearned) {
      nextCard();
    }
  }

  function shuffleCards() {
    if (!currentCollection) return;
    const cards = [...currentCollection.cards];
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    const updated = { ...currentCollection, cards };
    setCurrentCollection(updated);
    setCollections(prev => prev.map(c => c.id === currentCollection.id ? updated : c));
    setCurrentCardIndex(0);
    setIsFlipped(false);
  }

  function getProgress() {
    if (!currentCollection) return 0;
    const total = currentCollection.cards.length;
    const learned = currentCollection.cards.filter(c => c.isLearned).length;
    return total > 0 ? Math.round((learned / total) * 100) : 0;
  }

  function getStats() {
    if (!currentCollection) return { total: 0, learned: 0, remaining: 0 };
    const total = currentCollection.cards.length;
    const learned = currentCollection.cards.filter(c => c.isLearned).length;
    return { total, learned, remaining: total - learned };
  }

  return (
    <MainLayout>
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <SquareLibrary className="h-8 w-8 text-neon-purple" />
              Flashcards
            </h1>
            <p className="text-muted-foreground mt-1">Spaced repetition flashcards for effective memorization</p>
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
                  <DialogTitle>Generate Flashcards with AI</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Input
                    value={generateTopic}
                    onChange={(e) => setGenerateTopic(e.target.value)}
                    placeholder="Topic (e.g., 'Spanish Vocabulary', 'Anatomy', 'Programming Concepts')"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      type="number"
                      min={5}
                      max={100}
                      value={generateCount}
                      onChange={(e) => setGenerateCount(parseInt(e.target.value))}
                      placeholder="Number of cards"
                    />
                  </div>
                  <Textarea
                    value={generateSource}
                    onChange={(e) => setGenerateSource(e.target.value)}
                    placeholder="Optional: Paste source material..."
                    className="min-h-[150px]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>Cancel</Button>
                  <Button onClick={handleGenerateFlashcards} disabled={isGenerating || !generateTopic.trim()}>
                    {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <> <Sparkles className="h-4 w-4 mr-2" /> Generate</> }
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="neon">
                  <Plus className="h-4 w-4 mr-2" /> New Collection
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Collection</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Input
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    placeholder="Collection name"
                    autoFocus
                  />
                  <Input
                    value={newCollectionSubject}
                    onChange={(e) => setNewCollectionSubject(e.target.value)}
                    placeholder="Subject (optional)"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
                  <Button onClick={handleCreateCollection} disabled={!newCollectionName.trim()}>Create</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Collections List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Collections
            </CardTitle>
          </CardHeader>
          <CardContent>
            {collections.length === 0 ? (
              <div className="text-center py-8">
                <SquareLibrary className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground">No collections yet</p>
                <p className="text-sm text-muted-foreground mt-1">Create a collection or generate flashcards with AI</p>
              </div>
            ) : (
              <ScrollArea className="h-40">
                <div className="flex gap-3 pb-4">
                  {collections.map(collection => (
                    <button
                      key={collection.id}
                      onClick={() => { setCurrentCollection(collection); setCurrentCardIndex(0); setIsFlipped(false); }}
                      className={cn(
                        'flex flex-col min-w-[200px] max-w-[250px] p-4 rounded-lg border transition-colors',
                        currentCollection?.id === collection.id
                          ? 'border-neon-purple bg-neon-purple/10'
                          : 'hover:bg-accent hover:border-neon-purple/30'
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium truncate">{collection.name}</h4>
                        <span className="text-xs px-2 py-0.5 rounded bg-neon-purple/20 text-neon-purple">
                          {collection.cards.length} cards
                        </span>
                      </div>
                      {collection.subject && (
                        <span className="text-xs text-muted-foreground mb-2">{collection.subject}</span>
                      )}
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{collection.cards.filter(c => c.isLearned).length}/{collection.cards.length} learned</span>
                        <Progress value={collection.cards.length > 0 ? Math.round((collection.cards.filter(c => c.isLearned).length / collection.cards.length) * 100) : 0} className="h-1.5 flex-1" />
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Study Mode */}
        {currentCollection && (
          <Card className="animate-fade-in">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{currentCollection.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {currentCollection.subject || 'General'} • {currentCollection.cards.length} cards
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={showOnlyUnlearned}
                      onChange={(e) => { setShowOnlyUnlearned(e.target.current.checked); setCurrentCardIndex(0); }}
                    />
                    Unlearned only
                  </label>
                  <Button variant="outline" size="icon" onClick={shuffleCards} title="Shuffle">
                    <Shuffle className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => setEditingCollection(currentCollection)} title="Edit">
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-4 mt-4">
                <Progress value={getProgress()} className="flex-1 h-2" />
                <span className="text-sm text-muted-foreground w-20 text-right">{getProgress()}%</span>
              </div>
            </CardHeader>
            <CardContent>
              {getFilteredCards().length === 0 ? (
                <div className="text-center py-16">
                  <SquareLibrary className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                  <h3 className="text-xl font-bold mb-2">{showOnlyUnlearned ? 'All cards learned!' : 'No cards in this collection'}</h3>
                  <p className="text-muted-foreground mb-4">
                    {showOnlyUnlearned
                      ? 'Great job! You\'ve mastered all cards in this collection.'
                      : 'Add cards to start studying.'}
                  </p>
                  {!showOnlyUnlearned && (
                    <Button variant="neon" onClick={() => setEditingCollection(currentCollection)}>
                      <Plus className="h-4 w-4 mr-2" /> Add Cards
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  {/* Flashcard */}
                  <div className="relative perspective-1000" style={{ height: '300px' }}>
                    <div
                      ref={cardRef}
                      className={cn(
                        'w-full h-full transition-transform duration-700 transform-style-3d cursor-pointer',
                        isFlipped && 'rotate-y-180'
                      )}
                      onClick={flipCard}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && flipCard()}
                    >
                      {/* Front */}
                      <div className="absolute w-full h-full backface-hidden rounded-xl border bg-card p-8 flex items-center justify-center text-center">
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          {getCurrentCard()?.front || 'No card'}
                        </div>
                        {!isFlipped && (
                          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-muted-foreground animate-pulse">
                            Click or press Space to flip
                          </div>
                        )}
                      </div>

                      {/* Back */}
                      <div className="absolute w-full h-full backface-hidden rounded-xl border bg-card p-8 flex items-center justify-center text-center rotate-y-180">
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          {getCurrentCard()?.back || 'No answer'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Navigation */}
                  <div className="flex items-center justify-between mt-6">
                    <Button
                      variant="outline"
                      onClick={prevCard}
                      disabled={getFilteredCards().length <= 1}
                    >
                      <ChevronLeft className="h-4 w-4 mr-2" /> Previous
                    </Button>

                    <div className="flex items-center gap-4">
                      <span className="text-sm text-muted-foreground">
                        {currentCardIndex + 1} / {getFilteredCards().length}
                      </span>
                    </div>

                    <Button
                      variant="outline"
                      onClick={nextCard}
                      disabled={getFilteredCards().length <= 1}
                    >
                      Next <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>

                  {/* Learn/Review Buttons */}
                  <div className="flex justify-center gap-4 mt-6 pt-6 border-t">
                    <Button
                      variant={isFlipped && !getCurrentCard()?.isLearned ? 'neon' : 'outline'}
                      size="lg"
                      onClick={() => markLearned(true)}
                      disabled={!isFlipped || getCurrentCard()?.isLearned}
                      className="min-w-[140px]"
                    >
                      <Check className="h-4 w-4 mr-2" /> Got it
                    </Button>
                    <Button
                      variant={isFlipped && getCurrentCard()?.isLearned ? 'destructive' : 'outline'}
                      size="lg"
                      onClick={() => markLearned(false)}
                      disabled={!isFlipped || !getCurrentCard()?.isLearned}
                      className="min-w-[140px]"
                    >
                      <X className="h-4 w-4 mr-2" /> Need review
                    </Button>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t">
                    <div className="text-center p-3 rounded-lg bg-green-500/10">
                      <p className="text-2xl font-bold text-green-500">{getStats().learned}</p>
                      <p className="text-xs text-muted-foreground">Learned</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-yellow-500/10">
                      <p className="text-2xl font-bold text-yellow-500">{getStats().remaining}</p>
                      <p className="text-xs text-muted-foreground">Remaining</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-blue-500/10">
                      <p className="text-2xl font-bold text-blue-500">{getStats().total}</p>
                      <p className="text-xs text-muted-foreground">Total</p>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Edit Collection Dialog */}
        <Dialog open={!!editingCollection} onOpenChange={open => !open && setEditingCollection(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>{editingCollection?.name || 'Edit Collection'}</DialogTitle>
            </DialogHeader>
            {editingCollection && (
              <div className="space-y-4 py-4 max-h-[60vh] overflow-auto">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    value={editingCollection.name}
                    onChange={(e) => { editingCollection.name = e.target.value; }}
                    placeholder="Collection name"
                  />
                  <Input
                    value={editingCollection.subject || ''}
                    onChange={(e) => { editingCollection.subject = e.target.value; }}
                    placeholder="Subject"
                  />
                </div>
                <Textarea
                  value={editingCollection.description || ''}
                  onChange={(e) => { editingCollection.description = e.target.value; }}
                  placeholder="Description"
                  rows={3}
                />
                <div className="flex justify-between items-center">
                  <h4 className="font-medium">Cards ({editingCollection.cards.length})</h4>
                  <Button variant="outline" size="sm" onClick={() => {
                    const newCard: Flashcard = { id: uuidv4(), front: '', back: '', isLearned: false, reviewCount: 0 };
                    editingCollection.cards.push(newCard);
                    setEditingCollection({ ...editingCollection });
                  }}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Card
                  </Button>
                </div>
                <div className="space-y-3 max-h-[300px] overflow-auto">
                  {editingCollection.cards.map((card, idx) => (
                    <div key={card.id} className="border rounded-lg p-3 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-muted-foreground">Card {idx + 1}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                          editingCollection.cards.splice(idx, 1);
                          setEditingCollection({ ...editingCollection });
                        }}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <Textarea
                        value={card.front}
                        onChange={(e) => { card.front = e.target.value; }}
                        placeholder="Front (question)"
                        rows={2}
                      />
                      <Textarea
                        value={card.back}
                        onChange={(e) => { card.back = e.target.value; }}
                        placeholder="Back (answer)"
                        rows={2}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setEditingCollection(null)}>Cancel</Button>
                  <Button onClick={() => {
                    fetch(`/api/flashcards/${editingCollection.id}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(editingCollection),
                    }).then(() => {
                      setCollections(prev => prev.map(c => c.id === editingCollection.id ? editingCollection : c));
                      setCurrentCollection(editingCollection);
                      setEditingCollection(null);
                    });
                  }}>
                    <Check className="h-4 w-4 mr-2" /> Save
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}