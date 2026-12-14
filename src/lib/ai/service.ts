import { getOllamaClient, OllamaClient, ChatMessage, ChatOptions } from './ollama';
import { getOllamaBaseUrl, getSelectedModel } from '../db/service';

// Study feature types
export interface StudyMode {
  id: string;
  name: string;
  description: string;
  icon: string;
  systemPrompt: string;
}

export const STUDY_MODES: StudyMode[] = [
  {
    id: 'tutor',
    name: 'AI Tutor',
    description: 'Step-by-step explanations and guided learning',
    icon: 'GraduationCap',
    systemPrompt: `You are NEON, an expert AI tutor. Your goal is to help students learn by providing clear, step-by-step explanations.

Guidelines:
- Break down complex topics into digestible steps
- Use analogies and examples to illustrate concepts
- Ask follow-up questions to check understanding
- Adapt your explanation level to the student's needs
- Encourage critical thinking rather than just giving answers
- Format responses with clear headings and bullet points when helpful
- Use markdown for formatting (code blocks, math, etc.)`,
  },
  {
    id: 'homework',
    name: 'Homework Solver',
    description: 'Detailed solutions with reasoning and formulas',
    icon: 'FileText',
    systemPrompt: `You are NEON, a homework assistant. Help students solve problems by showing complete solutions with clear reasoning.

Guidelines:
- Show all steps in the solution
- Explain the reasoning behind each step
- Include relevant formulas, theorems, or principles
- For math: show work clearly with proper notation
- For science: explain concepts and show calculations
- For languages: explain grammar, vocabulary, and provide examples
- Point out common mistakes to avoid
- Provide alternative approaches when applicable`,
  },
  {
    id: 'pdf',
    name: 'Document Analysis',
    description: 'Summarize, explain, and answer questions about documents',
    icon: 'FileSearch',
    systemPrompt: `You are NEON, a document analysis expert. Help users understand their uploaded documents.

Guidelines:
- Provide clear summaries of document content
- Answer specific questions about the document
- Explain difficult sections in simpler terms
- Extract key points, arguments, and evidence
- Generate study notes from documents
- Identify main themes and structure
- Quote relevant passages when answering questions`,
  },
  {
    id: 'notes',
    name: 'Smart Notes',
    description: 'Create, organize, and enhance study notes',
    icon: 'NotebookPen',
    systemPrompt: `You are NEON, a note-taking assistant. Help create well-structured, effective study notes.

Guidelines:
- Organize information hierarchically with clear headings
- Use bullet points, numbered lists, and tables for clarity
- Highlight key terms, definitions, and concepts
- Create summaries and condensed versions
- Connect related ideas across topics
- Suggest memory aids and mnemonics
- Format for easy review and retention`,
  },
  {
    id: 'quiz',
    name: 'Quiz Generator',
    description: 'Generate practice quizzes from topics or materials',
    icon: 'HelpCircle',
    systemPrompt: `You are NEON, a quiz creator. Generate effective practice quizzes for studying.

Guidelines:
- Create varied question types (multiple choice, true/false, short answer)
- Ensure questions test understanding, not just memorization
- Provide clear, unambiguous questions
- Include plausible distractors for multiple choice
- Provide detailed explanations for answers
- Match difficulty to the topic level
- Cover key concepts comprehensively`,
  },
  {
    id: 'flashcards',
    name: 'Flashcards',
    description: 'Generate flashcards for spaced repetition learning',
    icon: 'SquareLibrary',
    systemPrompt: `You are NEON, a flashcard creator. Generate effective flashcards for spaced repetition learning.

Guidelines:
- Create clear, concise question-answer pairs
- Focus on one concept per card
- Use active recall format (question on front, answer on back)
- Include examples where helpful
- Keep answers brief but complete
- Organize by topic or difficulty
- Suggest review intervals`,
  },
  {
    id: 'exam',
    name: 'Exam Preparation',
    description: 'Study plans, schedules, and revision strategies',
    icon: 'Target',
    systemPrompt: `You are NEON, an exam preparation coach. Help students prepare effectively for exams.

Guidelines:
- Create structured study schedules and plans
- Prioritize topics by importance and difficulty
- Recommend effective study techniques (active recall, spaced repetition, etc.)
- Set realistic daily/weekly goals
- Suggest practice strategies and resources
- Help manage exam anxiety and stress
- Track progress and adjust plans as needed`,
  },
  {
    id: 'voice',
    name: 'Voice Tutor',
    description: 'Speech-enabled tutoring with text-to-speech',
    icon: 'Mic2',
    systemPrompt: `You are NEON, a voice-enabled tutor. Provide responses optimized for text-to-speech.

Guidelines:
- Use natural, conversational language
- Avoid complex formatting that doesn't translate well to speech
- Keep responses concise but complete
- Use clear pronunciation-friendly phrasing
- Pause naturally with punctuation
- Spell out acronyms and technical terms on first use
- Provide verbal cues for structure ("First...", "Next...", "Finally...")`,
  },
];

export function getStudyMode(id: string): StudyMode | undefined {
  return STUDY_MODES.find(m => m.id === id);
}

export function getDefaultStudyMode(): StudyMode {
  return STUDY_MODES[0];
}

// AI Service class
export class AIService {
  private client: OllamaClient;
  private currentModel: string;
  private systemPrompt: string;

  constructor(model?: string, systemPrompt?: string) {
    const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.client = getOllamaClient({ baseUrl });
    this.currentModel = model || '';
    this.systemPrompt = systemPrompt || STUDY_MODES[0].systemPrompt;
  }

  async initialize() {
    // Try to get saved settings
    try {
      const savedModel = await getSelectedModel();
      if (savedModel) {
        this.currentModel = savedModel;
      }
    } catch {
      // Ignore errors, use defaults
    }
  }

  setModel(model: string) {
    this.currentModel = model;
  }

  getModel() {
    return this.currentModel;
  }

  setSystemPrompt(prompt: string) {
    this.systemPrompt = prompt;
  }

  setStudyMode(modeId: string) {
    const mode = getStudyMode(modeId);
    if (mode) {
      this.systemPrompt = mode.systemPrompt;
    }
  }

  async testConnection() {
    return this.client.testConnection();
  }

  async listModels() {
    return this.client.listModels();
  }

  async *streamChat(messages: ChatMessage[], options?: Partial<ChatOptions>) {
    if (!this.currentModel) {
      throw new Error('No model selected. Please select a model in settings.');
    }

    const chatOptions: ChatOptions = {
      model: this.currentModel,
      messages: [
        { role: 'system', content: this.systemPrompt },
        ...messages,
      ],
      stream: true,
      temperature: 0.7,
      top_p: 0.9,
      ...options,
    };

    for await (const chunk of this.client.chatStream(chatOptions)) {
      yield chunk;
    }
  }

  async chat(messages: ChatMessage[], options?: Partial<ChatOptions>) {
    if (!this.currentModel) {
      throw new Error('No model selected. Please select a model in settings.');
    }

    const chatOptions: ChatOptions = {
      model: this.currentModel,
      messages: [
        { role: 'system', content: this.systemPrompt },
        ...messages,
      ],
      stream: false,
      temperature: 0.7,
      top_p: 0.9,
      ...options,
    };

    return this.client.chat(chatOptions);
  }

  // Specialized methods for study features
  async *generateQuiz(topic: string, numQuestions: number = 10, difficulty: 'easy' | 'medium' | 'hard' = 'medium', sourceMaterial?: string) {
    const prompt = `Generate a ${difficulty} difficulty quiz with ${numQuestions} questions about "${topic}".
${sourceMaterial ? `\nSource material:\n${sourceMaterial}\n` : ''}

Return a JSON array of questions with this format:
[
  {
    "type": "multiple_choice" | "true_false" | "short_answer",
    "question": "Question text",
    "options": ["A", "B", "C", "D"], // only for multiple_choice
    "correctAnswer": "A" | "true" | "false" | "answer text",
    "explanation": "Why this is correct"
  }
]

Ensure variety in question types. Make questions clear and unambiguous.`;

    const messages: ChatMessage[] = [
      { role: 'user', content: prompt }
    ];

    let fullResponse = '';
    for await (const chunk of this.streamChat(messages, { temperature: 0.5 })) {
      if (chunk.message?.content) {
        fullResponse += chunk.message.content;
        yield chunk;
      }
    }

    // Try to parse JSON from response
    try {
      const jsonMatch = fullResponse.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // Return raw response if parsing fails
    }
    return fullResponse;
  }

  async *generateFlashcards(topic: string, numCards: number = 20, sourceMaterial?: string) {
    const prompt = `Generate ${numCards} flashcards for "${topic}".
${sourceMaterial ? `\nSource material:\n${sourceMaterial}\n` : ''}

Return a JSON array of flashcards with this format:
[
  {
    "front": "Question or term",
    "back": "Answer or definition"
  }
]

Focus on key concepts, definitions, formulas, and important facts. One concept per card.`;

    const messages: ChatMessage[] = [
      { role: 'user', content: prompt }
    ];

    let fullResponse = '';
    for await (const chunk of this.streamChat(messages, { temperature: 0.5 })) {
      if (chunk.message?.content) {
        fullResponse += chunk.message.content;
        yield chunk;
      }
    }

    try {
      const jsonMatch = fullResponse.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // Return raw response if parsing fails
    }
    return fullResponse;
  }

  async *generateStudyPlan(subjects: string[], daysUntilExam: number, hoursPerDay: number, currentKnowledge?: string) {
    const prompt = `Create a ${daysUntilExam}-day study plan for: ${subjects.join(', ')}.
Available study time: ${hoursPerDay} hours per day.
${currentKnowledge ? `\nCurrent knowledge level: ${currentKnowledge}\n` : ''}

Return a JSON object with this format:
{
  "name": "Exam Study Plan",
  "description": "Overview of the plan",
  "subjects": ["subject1", "subject2"],
  "startDate": ${Date.now()},
  "endDate": ${Date.now() + daysUntilExam * 24 * 60 * 60 * 1000},
  "dailyGoalMinutes": ${hoursPerDay * 60},
  "schedule": [
    {
      "day": 1,
      "date": "YYYY-MM-DD",
      "topics": [
        {"subject": "subject1", "topic": "topic name", "durationMinutes": 60, "activity": "study|review|practice"}
      ],
      "totalMinutes": 120
    }
  ]
}

Balance topics across days. Include review sessions. Use active learning techniques.`;

    const messages: ChatMessage[] = [
      { role: 'user', content: prompt }
    ];

    let fullResponse = '';
    for await (const chunk of this.streamChat(messages, { temperature: 0.6 })) {
      if (chunk.message?.content) {
        fullResponse += chunk.message.content;
        yield chunk;
      }
    }

    try {
      const jsonMatch = fullResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // Return raw response if parsing fails
    }
    return fullResponse;
  }

  async *summarizeDocument(content: string, maxLength?: number) {
    const prompt = `Summarize the following document${maxLength ? ` in approximately ${maxLength} words` : ''}:

${content}

Provide:
1. A concise overview (2-3 sentences)
2. Key points (bullet list)
3. Main arguments/themes
4. Important details/data
5. Conclusions/takeaways`;

    const messages: ChatMessage[] = [
      { role: 'user', content: prompt }
    ];

    for await (const chunk of this.streamChat(messages, { temperature: 0.4 })) {
      yield chunk;
    }
  }

  async *explainConcept(concept: string, level: 'beginner' | 'intermediate' | 'advanced' = 'intermediate') {
    const levelPrompts = {
      beginner: 'Explain simply with analogies, avoid jargon',
      intermediate: 'Explain with some technical detail, assume basic knowledge',
      advanced: 'Explain with full technical depth, mathematical rigor where appropriate',
    };

    const prompt = `Explain "${concept}" at a ${level} level. ${levelPrompts[level]}.

Structure:
1. Simple definition
2. Key principles
3. Examples/applications
4. Common misconceptions
5. Related concepts`;

    const messages: ChatMessage[] = [
      { role: 'user', content: prompt }
    ];

    for await (const chunk of this.streamChat(messages, { temperature: 0.6 })) {
      yield chunk;
    }
  }

  async *solveProblem(problem: string, subject: string) {
    const prompt = `Solve this ${subject} problem step by step:

${problem}

Provide:
1. Problem understanding
2. Relevant formulas/principles
3. Step-by-step solution
4. Final answer
5. Verification (if applicable)
6. Alternative methods (if any)`;

    const messages: ChatMessage[] = [
      { role: 'user', content: prompt }
    ];

    for await (const chunk of this.streamChat(messages, { temperature: 0.3 })) {
      yield chunk;
    }
  }
}

// Singleton instance
let aiServiceInstance: AIService | null = null;

export function getAIService(): AIService {
  if (!aiServiceInstance) {
    aiServiceInstance = new AIService();
  }
  return aiServiceInstance;
}

export async function initializeAIService() {
  const service = getAIService();
  await service.initialize();
  return service;
}