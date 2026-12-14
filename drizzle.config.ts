import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_jI3DMG4LAHBx@ep-crimson-silence-bghk6oow-pooler.c-9.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  },
});