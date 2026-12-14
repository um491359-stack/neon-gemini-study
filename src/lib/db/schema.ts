import { pgTable, text, timestamp, integer, real, index } from 'drizzle-orm/pg-core';

// Conversations table
export const conversations = pgTable('conversations', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  model: text('model'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  updatedAtIdx: index('conversations_updated_at_idx').on(table.updatedAt),
}));

// Messages table
export const messages = pgTable('messages', {
  id: text('id').primaryKey(),
  conversationId: text('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  role: text('role').notNull(), // 'user' | 'assistant' | 'system'
  content: text('content').notNull(),
  metadata: text('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  conversationIdIdx: index('messages_conversation_id_idx').on(table.conversationId),
}));

// Notes table
export const notes = pgTable('notes', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  subject: text('subject'),
  tags: text('tags'),
  sourceConversationId: text('source_conversation_id').references(() => conversations.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  subjectIdx: index('notes_subject_idx').on(table.subject),
}));

// Flashcard collections table
export const flashcardCollections = pgTable('flashcard_collections', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  subject: text('subject'),
  sourceNoteId: text('source_note_id').references(() => notes.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  subjectIdx: index('flashcard_collections_subject_idx').on(table.subject),
}));

// Flashcards table
export const flashcards = pgTable('flashcards', {
  id: text('id').primaryKey(),
  collectionId: text('collection_id').notNull().references(() => flashcardCollections.id, { onDelete: 'cascade' }),
  front: text('front').notNull(),
  back: text('back').notNull(),
  isLearned: integer('is_learned').default(0).notNull(), // 0 or 1
  reviewCount: integer('review_count').default(0).notNull(),
  lastReviewedAt: timestamp('last_reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  collectionIdIdx: index('flashcards_collection_id_idx').on(table.collectionId),
}));

// Quizzes table
export const quizzes = pgTable('quizzes', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  subject: text('subject'),
  questions: text('questions').notNull(), // JSON
  sourceNoteId: text('source_note_id').references(() => notes.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  subjectIdx: index('quizzes_subject_idx').on(table.subject),
}));

// Quiz attempts table
export const quizAttempts = pgTable('quiz_attempts', {
  id: text('id').primaryKey(),
  quizId: text('quiz_id').notNull().references(() => quizzes.id, { onDelete: 'cascade' }),
  answers: text('answers').notNull(),
  score: real('score').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  correctAnswers: integer('correct_answers').notNull(),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
}, (table) => ({
  quizIdIdx: index('quiz_attempts_quiz_id_idx').on(table.quizId),
}));

// Study plans table
export const studyPlans = pgTable('study_plans', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  subjects: text('subjects').notNull(),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  dailyGoalMinutes: integer('daily_goal_minutes').default(60).notNull(),
  isActive: integer('is_active').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Study sessions table
export const studySessions = pgTable('study_sessions', {
  id: text('id').primaryKey(),
  planId: text('plan_id').references(() => studyPlans.id, { onDelete: 'cascade' }),
  subject: text('subject').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  notes: text('notes'),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
}, (table) => ({
  planIdIdx: index('study_sessions_plan_id_idx').on(table.planId),
}));

// Settings table
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Documents table
export const documents = pgTable('documents', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  size: integer('size').notNull(),
  content: text('content'),
  conversationId: text('conversation_id').references(() => conversations.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  conversationIdIdx: index('documents_conversation_id_idx').on(table.conversationId),
}));

// Type exports
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Note = typeof notes.$inferSelect;
export type Flashcard = typeof flashcards.$inferSelect;
export type FlashcardCollection = typeof flashcardCollections.$inferSelect;
export type Quiz = typeof quizzes.$inferSelect;
export type QuizAttempt = typeof quizAttempts.$inferSelect;
export type StudyPlan = typeof studyPlans.$inferSelect;
export type StudySession = typeof studySessions.$inferSelect;
export type Setting = typeof settings.$inferSelect;
export type Document = typeof documents.$inferSelect;