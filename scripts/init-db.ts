import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../src/lib/db/schema';

async function main() {
  console.log('Initializing NEON Gemini Study PostgreSQL database...');

  const connectionString = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_jI3DMG4LAHBx@ep-crimson-silence-bghk6oow-pooler.c-9.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
  const sql = postgres(connectionString, { prepare: false });
  const db = drizzle(sql, { schema });

  console.log('Database connected. Tables will be created by the application layer or drizzle-kit push.');
  console.log('Inserting default settings...');

  const now = Date.now();
  const defaultSettings = [
    { key: 'ollamaBaseUrl', value: 'http://localhost:11434', updatedAt: now },
    { key: 'selectedModel', value: '', updatedAt: now },
    { key: 'theme', value: 'dark', updatedAt: now },
    { key: 'responseLength', value: 'balanced', updatedAt: now },
    { key: 'enableStreaming', value: 'true', updatedAt: now },
    { key: 'showThinking', value: 'false', updatedAt: now },
  ];

  for (const setting of defaultSettings) {
    await db.insert(schema.settings)
      .values(setting)
      .onConflictDoUpdate({
        target: schema.settings.key,
        set: { value: setting.value, updatedAt: setting.updatedAt }
      });
  }

  console.log('Default settings initialized successfully.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});