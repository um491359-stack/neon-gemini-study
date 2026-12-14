'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
  Mic2,
  MicOff,
  Volume2,
  VolumeX,
  Loader2,
  Sparkles,
  Play,
  Pause,
  Stop,
  Send,
  Trash2,
  Copy,
  Download,
  Settings,
  Brain,
  MessageSquare,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AIService } from '@/lib/ai/service';
import { v4 as uuidv4 } from 'uuid';

interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  audioUrl?: string;
}

const VOICES = [
  { name: 'Default', lang: 'en-US' },
  { name: 'US English Female', lang: 'en-US', gender: 'female' },
  { name: 'US English Male', lang: 'en-US', gender: 'male' },
  { name: 'UK English Female', lang: 'en-GB', gender: 'female' },
  { name: 'UK English Male', lang: 'en-GB', gender: 'male' },
];

const STUDY_MODES = [
  { id: 'tutor', name: 'AI Tutor', icon: Brain },
  { id: 'homework', name: 'Homework Help', icon: MessageSquare },
  { id: 'explain', name: 'Explain Concept', icon: Sparkles },
  { id: 'practice', name: 'Practice Questions', icon: MessageSquare },
];

export default function VoicePage() {
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0]);
  const [speechRate, setSpeechRate] = useState(1);
  const [speechPitch, setSpeechPitch] = useState(1);
  const [speechVolume, setSpeechVolume] = useState(1);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [studyMode, setStudyMode] = useState('tutor');
  const [transcript, setTranscript] = useState('');
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [synthesis, setSynthesis] = useState<SpeechSynthesis | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  const aiService = AIService.getInstance();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    aiService.initialize();
    initSpeechRecognition();
    initSpeechSynthesis();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function initSpeechRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recog = new SpeechRecognition();
      recog.continuous = true;
      recog.interimResults = true;
      recog.lang = 'en-US';

      recog.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }
        setTranscript(finalTranscript + interimTranscript);
      };

      recog.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error !== 'no-speech') {
          setIsListening(false);
        }
      };

      recog.onend = () => {
        if (isListening) {
          recog.start();
        }
      };

      setRecognition(recog);
    }
  }

  function initSpeechSynthesis() {
    if ('speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      setSynthesis(synth);

      const loadVoices = () => {
        const availableVoices = synth.getVoices();
        setVoices(availableVoices);
        if (availableVoices.length > 0 && !selectedVoice.lang) {
          setSelectedVoice({ name: availableVoices[0].name, lang: availableVoices[0].lang });
        }
      };

      loadVoices();
      synth.onvoiceschanged = loadVoices;
    }
  }

  function toggleListening() {
    if (!recognition) return;

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      recognition.start();
      setIsListening(true);
    }
  }

  function speakText(text: string) {
    if (!synthesis) return;

    synthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find(v => v.name === selectedVoice.name) || voices[0];
    if (voice) utterance.voice = voice;
    utterance.rate = speechRate;
    utterance.pitch = speechPitch;
    utterance.volume = speechVolume;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthesis.speak(utterance);
  }

  function stopSpeaking() {
    if (synthesis) {
      synthesis.cancel();
      setIsSpeaking(false);
    }
  }

  async function sendMessage() {
    const text = transcript || '';
    if (!text.trim() && messages.length === 0) return;

    const userMessage: VoiceMessage = {
      id: uuidv4(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);
    setTranscript('');
    setIsProcessing(true);

    aiService.setStudyMode(studyMode);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      history.push({ role: 'user', content: text });

      let fullResponse = '';
      for await (const chunk of aiService.streamChat(history)) {
        if (chunk.message?.content) {
          fullResponse += chunk.message.content;
        }
        if (chunk.done) break;
      }

      const assistantMessage: VoiceMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: fullResponse,
        timestamp: Date.now(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (autoSpeak && fullResponse) {
        speakText(fullResponse);
      }
    } catch (error) {
      console.error('Voice chat error:', error);
      const errorMessage: VoiceMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  }

  function replayMessage(message: VoiceMessage) {
    speakText(message.content);
  }

  function copyMessage(content: string) {
    navigator.clipboard.writeText(content);
  }

  function clearConversation() {
    if (confirm('Clear all messages?')) {
      setMessages([]);
      stopSpeaking();
    }
  }

  function exportConversation() {
    const data = messages.map(m => `${m.role}: ${m.content}`).join('\n\n');
    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voice-conversation-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <MainLayout>
      <div className="h-[calc(100vh-4rem)] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b bg-card/50 p-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Mic2 className="h-6 w-6 text-neon-purple" />
              Voice Tutor
            </h1>
            <Select value={studyMode} onValueChange={setStudyMode}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                {STUDY_MODES.map(mode => (
                  <SelectItem key={mode.id} value={mode.id}>
                    <mode.icon className="h-4 w-4 mr-2" /> {mode.name}
                  </SelectItem>
                ))}
              </SelectContent            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setShowSettings(!showSettings)}>
              <Settings className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={clearConversation}>
              <Trash2 className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={exportConversation}>
              <Download className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="border-b bg-card/50 p-4 animate-slide-down">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Voice</label>
                <Select value={selectedVoice.name} onValueChange={name => {
                  const voice = voices.find(v => v.name === name) || VOICES.find(v => v.name === name);
                  if (voice) setSelectedVoice(voice);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select voice" />
                  </SelectTrigger>
                  <SelectContent>
                    {voices.length > 0 ? (
                      voices.map(v => <SelectItem key={v.name} value={v.name}>{v.name} ({v.lang})</SelectItem>)
                    ) : (
                      VOICES.map(v => <SelectItem key={v.name} value={v.name}>{v.name}</SelectItem>)
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Rate: {speechRate.toFixed(1)}x</label>
                <Slider
                  value={[speechRate]}
                  onValueChange={([v]) => setSpeechRate(v)}
                  min={0.5}
                  max={2}
                  step={0.1}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Pitch: {speechPitch.toFixed(1)}</label>
                <Slider
                  value={[speechPitch]}
                  onValueChange={([v]) => setSpeechPitch(v)}
                  min={0.5}
                  max={2}
                  step={0.1}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Volume: {Math.round(speechVolume * 100)}%</label>
                <Slider
                  value={[speechVolume]}
                  onValueChange={([v]) => setSpeechVolume(v)}
                  min={0}
                  max={1}
                  step={0.1}
                />
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <Switch checked={autoSpeak} onCheckedChange={setAutoSpeak} />
                  <span>Auto-speak responses</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-hidden relative">
          <div className="h-full p-4 space-y-4" style={{ overflowY: 'auto' }}>
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[60%] text-center text-muted-foreground">
                <div className="h-20 w-20 rounded-full bg-gradient-to-br from-neon-purple/20 to-neon-indigo/20 flex items-center justify-center mb-6">
                  <Mic2 className="h-10 w-10 text-neon-purple" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Voice-Enabled AI Tutor</h2>
                <p className="max-w-md mb-6">
                  Speak naturally to ask questions, get explanations, or practice concepts.
                  AI responses can be read aloud automatically.
                </p>
                <div className="flex flex-wrap gap-3 justify-center">
                  {STUDY_MODES.map(mode => (
                    <Button
                      key={mode.id}
                      variant="outline"
                      onClick={() => setStudyMode(mode.id)}
                      className={studyMode === mode.id ? 'border-neon-purple text-neon-purple' : ''}
                    >
                      <mode.icon className="h-4 w-4 mr-2" /> {mode.name}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map(message => (
                <div key={message.id} className={cn('flex gap-3 animate-fade-in', message.role === 'user' ? 'flex-row-reverse' : '')}>
                  {!message.role === 'user' && (
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-neon-purple to-neon-indigo flex items-center justify-center flex-shrink-0">
                      <Mic2 className="h-5 w-5 text-white" />
                    </div>
                  )}
                  <div className={cn('max-w-[80%] flex flex-col', message.role === 'user' ? 'items-end' : 'items-start')}>
                    <div className={cn(
                      'relative rounded-2xl px-4 py-3',
                      message.role === 'user'
                        ? 'bg-gradient-to-br from-neon-purple to-neon-indigo text-white rounded-br-md'
                        : 'bg-card border border-border rounded-bl-md'
                    )}>
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      {message.role === 'assistant' && (
                        <>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => replayMessage(message)}>
                            <Volume2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copyMessage(message.content)}>
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                  {message.role === 'user' && (
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <Mic2 className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Processing indicator */}
          {isProcessing && (
            <div className="absolute bottom-28 left-4 right-4 flex justify-center">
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

          {/* Speaking indicator */}
          {isSpeaking && !isProcessing && (
            <div className="absolute bottom-28 left-4 right-4 flex justify-center">
              <div className="bg-neon-purple/20 border border-neon-purple/30 rounded-2xl px-4 py-2 flex items-center gap-2 text-neon-purple">
                <Volume2 className="h-5 w-5 animate-pulse" />
                <span className="font-medium">Speaking...</span>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={stopSpeaking}>
                  <Stop className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t bg-card/50 p-4">
          <div className="flex items-center gap-3 mb-3">
            <Button
              variant={isListening ? 'neon' : 'outline'}
              size="lg"
              className="h-14 w-14 flex-shrink-0"
              onClick={toggleListening}
              disabled={isProcessing || isSpeaking}
            >
              {isListening ? <MicOff className="h-7 w-7" /> : <Mic2 className="h-7 w-7" />}
            </Button>
            <div className="flex-1">
              {isListening && (
                <div className="mb-2 p-3 bg-neon-purple/10 border border-neon-purple/30 rounded-lg animate-pulse">
                  <p className="font-medium text-neon-purple">Listening...</p>
                  <p className="text-sm">{transcript || 'Speak now...'}</p>
                </div>
              )}
              {!isListening && transcript && (
                <div className="mb-2 p-3 bg-muted rounded-lg">
                  <p className="font-medium">Recognized:</p>
                  <p className="text-sm">{transcript}</p>
                </div>
              )}
              <Textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Or type your message here..."
                className="min-h-[44px] max-h-32 resize-none"
                rows={1}
                disabled={isProcessing}
              />
            </div>
            <Button
              variant="neon"
              size="lg"
              className="h-14 w-14 flex-shrink-0"
              onClick={sendMessage}
              disabled={isProcessing || (!transcript.trim() && messages.length === 0)}
            >
              <Send className="h-6 w-6" />
            </Button>
          </div>

          {/* Quick Prompts */}
          <div className="flex flex-wrap gap-2">
            {[
              'Explain this simply',
              'Give me an example',
              'Create a practice question',
              'Summarize key points',
              'What should I study next?',
            ].map((prompt, i) => (
              <Button
                key={i}
                variant="outline"
                size="sm"
                onClick={() => { setTranscript(prompt); sendMessage(); }}
                disabled={isProcessing}
                className="h-auto py-2"
              >
                {prompt}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}