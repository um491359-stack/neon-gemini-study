import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_jI3DMG4LAHBx@ep-crimson-silence-bghk6oow-pooler.c-9.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

// Disable prefetch as it is not supported for "Transaction" pool mode
const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });