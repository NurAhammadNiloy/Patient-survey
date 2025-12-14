import { execSync } from 'child_process';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../');

// Load test env before touching Prisma
dotenv.config({ path: path.join(root, '.env.test') });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing. Set it in backend/.env.test to a Postgres URL.');
}

if (!/^postgres(ql)?:\/\//.test(process.env.DATABASE_URL)) {
  throw new Error('DATABASE_URL must start with postgresql:// or postgres://. Update backend/.env.test.');
}

// Reset schema before tests (fast + deterministic)
try {
  execSync('npx prisma db push --force-reset --schema ./prisma/schema.prisma', {
    cwd: root,
    stdio: 'inherit'
  });
} catch (err) {
  console.error('Failed to prepare test database (db push)', err);
  throw err;
}

// Seed minimal data for tests (avoid Prisma seed on Windows)
const prisma = new PrismaClient();

beforeAll(async () => {
  // Seed one scenario (optional for some tests)
  await prisma.scenario.create({
    data: {
      title: 'Test Scenario',
      summary: 'Seeded for automated tests',
      profileJson: '{}',
      personality: 'Calm'
    }
  });

  // ✅ Seed at least one question (this is what your failing test needs)
  await prisma.question.create({
    data: {
      id: 'test_question_1',
      section: 'Test',
      label: 'Full name',
      type: 'text', // matches enum QuestionType.text
      required: true,
      optionsJson: null,
      helperText: null,
      redFlagTag: null
    }
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});
