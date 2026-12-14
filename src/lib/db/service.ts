import { db } from './index';
import * as schema from './schema';
import { eq, desc, asc, like, or, and, sql, inArray } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

// ============ Conversations ============

export async function createConversation(title: string, model?: string) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.conversations).values({
    id,
    title,
    model,
    createdAt: now,
    updatedAt: now,
  });
  return { id, title, model, createdAt: now, updatedAt: now };
}

export async function getConversations(limit = 50, offset = 0) {
  return db.select()
    .from(schema.conversations)
    .orderBy(desc(schema.conversations.updatedAt))
    .limit(limit)
    .offset(offset);
}

export async function getConversation(id: string) {
  const result = await db.select()
    .from(schema.conversations)
    .where(eq(schema.conversations.id, id))
    .limit(1);
  return result[0];
}

export async function updateConversation(id: string, data: Partial<{ title: string; model: string }>) {
  const now = Date.now();
  await db.update(schema.conversations)
    .set({ ...data, updatedAt: now })
    .where(eq(schema.conversations.id, id));
  return getConversation(id);
}

export async function deleteConversation(id: string) {
  await db.delete(schema.conversations).where(eq(schema.conversations.id, id));
}

export async function searchConversations(query: string, limit = 20) {
  return db.select()
    .from(schema.conversations)
    .where(like(schema.conversations.title, `%${query}%`))
    .orderBy(desc(schema.conversations.updatedAt))
    .limit(limit);
}

// ============ Messages ============

export async function createMessage(
  conversationId: string,
  role: 'user' | 'assistant' | 'system',
  content: string,
  metadata?: any
) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.messages).values({
    id,
    conversationId,
    role,
    content,
    metadata: metadata ? JSON.stringify(metadata) : null,
    createdAt: now,
  });
  // Update conversation updatedAt
  await db.update(schema.conversations)
    .set({ updatedAt: now })
    .where(eq(schema.conversations.id, conversationId));
  return { id, conversationId, role, content, metadata, createdAt: now };
}

export async function getMessages(conversationId: string, limit = 100, offset = 0) {
  return db.select()
    .from(schema.messages)
    .where(eq(schema.messages.conversationId, conversationId))
    .orderBy(asc(schema.messages.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getRecentMessages(conversationId: string, limit = 10) {
  return db.select()
    .from(schema.messages)
    .where(eq(schema.messages.conversationId, conversationId))
    .orderBy(desc(schema.messages.createdAt))
    .limit(limit);
}

export async function deleteMessage(id: string) {
  await db.delete(schema.messages).where(eq(schema.messages.id, id));
}

// ============ Notes ============

export async function createNote(data: {
  title: string;
  content: string;
  subject?: string;
  tags?: string[];
  sourceConversationId?: string;
}) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.notes).values({
    id,
    title: data.title,
    content: data.content,
    subject: data.subject,
    tags: data.tags ? JSON.stringify(data.tags) : null,
    sourceConversationId: data.sourceConversationId,
    createdAt: now,
    updatedAt: now,
  });
  return { ...data, id, createdAt: now, updatedAt: now };
}

export async function getNotes(subject?: string, limit = 50, offset = 0) {
  const conditions = subject ? [eq(schema.notes.subject, subject)] : [];
  return db.select()
    .from(schema.notes)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.notes.updatedAt))
    .limit(limit)
    .offset(offset);
}

export async function getNote(id: string) {
  const result = await db.select()
    .from(schema.notes)
    .where(eq(schema.notes.id, id))
    .limit(1);
  return result[0];
}

export async function updateNote(id: string, data: Partial<{ title: string; content: string; subject: string; tags: string[] }>) {
  const now = Date.now();
  const updateData: any = { ...data, updatedAt: now };
  if (data.tags) updateData.tags = JSON.stringify(data.tags);
  await db.update(schema.notes)
    .set(updateData)
    .where(eq(schema.notes.id, id));
  return getNote(id);
}

export async function deleteNote(id: string) {
  await db.delete(schema.notes).where(eq(schema.notes.id, id));
}

export async function searchNotes(query: string, limit = 20) {
  return db.select()
    .from(schema.notes)
    .where(or(
      like(schema.notes.title, `%${query}%`),
      like(schema.notes.content, `%${query}%`),
      like(schema.notes.subject, `%${query}%`)
    ))
    .orderBy(desc(schema.notes.updatedAt))
    .limit(limit);
}

export async function getNoteSubjects() {
  const result = await db.selectDistinct({ subject: schema.notes.subject })
    .from(schema.notes)
    .where(sql`${schema.notes.subject} IS NOT NULL`);
  return result.map(r => r.subject).filter(Boolean) as string[];
}

// ============ Flashcards ============

export async function createFlashcardCollection(data: {
  name: string;
  description?: string;
  subject?: string;
  sourceNoteId?: string;
}) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.flashcardCollections).values({
    id,
    name: data.name,
    description: data.description,
    subject: data.subject,
    sourceNoteId: data.sourceNoteId,
    createdAt: now,
    updatedAt: now,
  });
  return { ...data, id, createdAt: now, updatedAt: now };
}

export async function getFlashcardCollections(subject?: string) {
  const conditions = subject ? [eq(schema.flashcardCollections.subject, subject)] : [];
  return db.select()
    .from(schema.flashcardCollections)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.flashcardCollections.updatedAt));
}

export async function getFlashcardCollection(id: string) {
  const result = await db.select()
    .from(schema.flashcardCollections)
    .where(eq(schema.flashcardCollections.id, id))
    .limit(1);
  return result[0];
}

export async function updateFlashcardCollection(id: string, data: Partial<{ name: string; description: string; subject: string }>) {
  const now = Date.now();
  await db.update(schema.flashcardCollections)
    .set({ ...data, updatedAt: now })
    .where(eq(schema.flashcardCollections.id, id));
  return getFlashcardCollection(id);
}

export async function deleteFlashcardCollection(id: string) {
  await db.delete(schema.flashcardCollections).where(eq(schema.flashcardCollections.id, id));
}

export async function createFlashcard(data: {
  collectionId: string;
  front: string;
  back: string;
}) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.flashcards).values({
    id,
    collectionId: data.collectionId,
    front: data.front,
    back: data.back,
    isLearned: false,
    reviewCount: 0,
    createdAt: now,
  });
  return { ...data, id, isLearned: false, reviewCount: 0, createdAt: now };
}

export async function getFlashcards(collectionId: string) {
  return db.select()
    .from(schema.flashcards)
    .where(eq(schema.flashcards.collectionId, collectionId))
    .orderBy(asc(schema.flashcards.createdAt));
}

export async function getFlashcard(id: string) {
  const result = await db.select()
    .from(schema.flashcards)
    .where(eq(schema.flashcards.id, id))
    .limit(1);
  return result[0];
}

export async function updateFlashcard(id: string, data: Partial<{ front: string; back: string; isLearned: boolean; reviewCount: number }>) {
  await db.update(schema.flashcards)
    .set(data)
    .where(eq(schema.flashcards.id, id));
  return getFlashcard(id);
}

export async function deleteFlashcard(id: string) {
  await db.delete(schema.flashcards).where(eq(schema.flashcards.id, id));
}

export async function markFlashcardReviewed(id: string, isLearned: boolean) {
  const now = Date.now();
  await db.update(schema.flashcards)
    .set({
      isLearned: isLearned ? 1 : 0,
      reviewCount: sql`${schema.flashcards.reviewCount} + 1`,
      lastReviewedAt: now,
    })
    .where(eq(schema.flashcards.id, id));
  return getFlashcard(id);
}

// ============ Quizzes ============

export async function createQuiz(data: {
  title: string;
  description?: string;
  subject?: string;
  questions: any[];
  sourceNoteId?: string;
}) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.quizzes).values({
    id,
    title: data.title,
    description: data.description,
    subject: data.subject,
    questions: JSON.stringify(data.questions),
    sourceNoteId: data.sourceNoteId,
    createdAt: now,
    updatedAt: now,
  });
  return { ...data, id, createdAt: now, updatedAt: now };
}

export async function getQuizzes(subject?: string) {
  const conditions = subject ? [eq(schema.quizzes.subject, subject)] : [];
  return db.select()
    .from(schema.quizzes)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.quizzes.updatedAt));
}

export async function getQuiz(id: string) {
  const result = await db.select()
    .from(schema.quizzes)
    .where(eq(schema.quizzes.id, id))
    .limit(1);
  const quiz = result[0];
  if (quiz) {
    return { ...quiz, questions: JSON.parse(quiz.questions) };
  }
  return null;
}

export async function updateQuiz(id: string, data: Partial<{ title: string; description: string; subject: string; questions: any[] }>) {
  const now = Date.now();
  const updateData: any = { ...data, updatedAt: now };
  if (data.questions) updateData.questions = JSON.stringify(data.questions);
  await db.update(schema.quizzes)
    .set(updateData)
    .where(eq(schema.quizzes.id, id));
  return getQuiz(id);
}

export async function deleteQuiz(id: string) {
  await db.delete(schema.quizzes).where(eq(schema.quizzes.id, id));
}

export async function createQuizAttempt(data: {
  quizId: string;
  answers: any[];
  score: number;
  totalQuestions: number;
  correctAnswers: number;
}) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.quizAttempts).values({
    id,
    quizId: data.quizId,
    answers: JSON.stringify(data.answers),
    score: data.score,
    totalQuestions: data.totalQuestions,
    correctAnswers: data.correctAnswers,
    completedAt: now,
  });
  return { ...data, id, completedAt: now };
}

export async function getQuizAttempts(quizId: string) {
  return db.select()
    .from(schema.quizAttempts)
    .where(eq(schema.quizAttempts.quizId, quizId))
    .orderBy(desc(schema.quizAttempts.completedAt));
}

// ============ Study Plans ============

export async function createStudyPlan(data: {
  name: string;
  description?: string;
  subjects: string[];
  startDate: number;
  endDate: number;
  dailyGoalMinutes?: number;
}) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.studyPlans).values({
    id,
    name: data.name,
    description: data.description,
    subjects: JSON.stringify(data.subjects),
    startDate: data.startDate,
    endDate: data.endDate,
    dailyGoalMinutes: data.dailyGoalMinutes || 60,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  return { ...data, id, isActive: true, createdAt: now, updatedAt: now };
}

export async function getStudyPlans(activeOnly = false) {
  const conditions = activeOnly ? [eq(schema.studyPlans.isActive, 1)] : [];
  return db.select()
    .from(schema.studyPlans)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.studyPlans.createdAt));
}

export async function getStudyPlan(id: string) {
  const result = await db.select()
    .from(schema.studyPlans)
    .where(eq(schema.studyPlans.id, id))
    .limit(1);
  const plan = result[0];
  if (plan) {
    return { ...plan, subjects: JSON.parse(plan.subjects) };
  }
  return null;
}

export async function updateStudyPlan(id: string, data: Partial<{ name: string; description: string; subjects: string[]; startDate: number; endDate: number; dailyGoalMinutes: number; isActive: boolean }>) {
  const now = Date.now();
  const updateData: any = { ...data, updatedAt: now };
  if (data.subjects) updateData.subjects = JSON.stringify(data.subjects);
  if (data.isActive !== undefined) updateData.isActive = data.isActive ? 1 : 0;
  await db.update(schema.studyPlans)
    .set(updateData)
    .where(eq(schema.studyPlans.id, id));
  return getStudyPlan(id);
}

export async function deleteStudyPlan(id: string) {
  await db.delete(schema.studyPlans).where(eq(schema.studyPlans.id, id));
}

// ============ Study Sessions ============

export async function createStudySession(data: {
  planId?: string;
  subject: string;
  durationMinutes: number;
  notes?: string;
}) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.studySessions).values({
    id,
    planId: data.planId,
    subject: data.subject,
    durationMinutes: data.durationMinutes,
    notes: data.notes,
    completedAt: now,
  });
  return { ...data, id, completedAt: now };
}

export async function getStudySessions(planId?: string, limit = 50) {
  const conditions = planId ? [eq(schema.studySessions.planId, planId)] : [];
  return db.select()
    .from(schema.studySessions)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.studySessions.completedAt))
    .limit(limit);
}

export async function getStudyStats(subject?: string, days = 30) {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  const conditions = [
    sql`${schema.studySessions.completedAt} >= ${since}`
  ];
  if (subject) conditions.push(eq(schema.studySessions.subject, subject));

  const sessions = await db.select()
    .from(schema.studySessions)
    .where(and(...conditions));

  const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const bySubject = sessions.reduce((acc, s) => {
    acc[s.subject] = (acc[s.subject] || 0) + s.durationMinutes;
    return acc;
  }, {} as Record<string, number>);

  return {
    totalSessions: sessions.length,
    totalMinutes,
    totalHours: Math.round(totalMinutes / 60 * 10) / 10,
    bySubject,
    averagePerDay: Math.round(totalMinutes / days * 10) / 10,
  };
}

// ============ Settings ============

export async function getSetting(key: string) {
  const result = await db.select()
    .from(schema.settings)
    .where(eq(schema.settings.key, key))
    .limit(1);
  return result[0]?.value;
}

export async function getAllSettings() {
  return db.select().from(schema.settings);
}

export async function setSetting(key: string, value: string) {
  const now = Date.now();
  await db.insert(schema.settings)
    .values({ key, value, updatedAt: now })
    .onConflictDoUpdate({
      target: schema.settings.key,
      set: { value, updatedAt: now },
    });
}

export async function getOllamaBaseUrl() {
  return getSetting('ollamaBaseUrl') || 'http://localhost:11434';
}

export async function setOllamaBaseUrl(url: string) {
  return setSetting('ollamaBaseUrl', url);
}

export async function getSelectedModel() {
  return getSetting('selectedModel') || '';
}

export async function setSelectedModel(model: string) {
  return setSetting('selectedModel', model);
}

export async function getTheme() {
  return getSetting('theme') || 'dark';
}

export async function setTheme(theme: string) {
  return setSetting('theme', theme);
}

// ============ Documents ============

export async function createDocument(data: {
  name: string;
  type: string;
  size: number;
  content?: string;
  conversationId?: string;
}) {
  const id = uuidv4();
  const now = Date.now();
  await db.insert(schema.documents).values({
    id,
    name: data.name,
    type: data.type,
    size: data.size,
    content: data.content,
    conversationId: data.conversationId,
    createdAt: now,
  });
  return { ...data, id, createdAt: now };
}

export async function getDocuments(conversationId?: string) {
  const conditions = conversationId ? [eq(schema.documents.conversationId, conversationId)] : [];
  return db.select()
    .from(schema.documents)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.documents.createdAt));
}

export async function getDocument(id: string) {
  const result = await db.select()
    .from(schema.documents)
    .where(eq(schema.documents.id, id))
    .limit(1);
  return result[0];
}

export async function deleteDocument(id: string) {
  await db.delete(schema.documents).where(eq(schema.documents.id, id));
}