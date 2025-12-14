import { CaseStatus } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { z } from 'zod';

import { prisma } from '../lib/prisma.js';
import { getAutofillAnswers, getPatientReply } from '../services/ai.js';
import { computeCoverage } from '../services/coverage.js';
import { ValidationError, validateAnswer } from '../services/validation.js';

type Question = Prisma.QuestionGetPayload<{}>;
type ChatMessage = Prisma.ChatMessageGetPayload<{}>;

const createCaseSchema = z.object({
  title: z.string().min(1),
  scenarioId: z.string().uuid().optional()
});

const answersSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      value: z.any().nullable()
    })
  )
});

const applyScenarioSchema = z.object({
  scenarioId: z.string().uuid()
});

const chatSchema = z.object({
  message: z.string().min(1)
});

const limiter = new RateLimiterMemory({ points: 5, duration: 60 });

export const casesRouter = Router();

async function ensureCase(caseId: string) {
  const found = await prisma.case.findUnique({ where: { id: caseId }, include: { profile: true } });
  if (!found) {
    const err = new ValidationError('Case not found');
    (err as any).status = 404;
    throw err;
  }
  return found;
}

/**
 * Create a new case
 */
casesRouter.post('/', async (req, res, next) => {
  try {
    const body = createCaseSchema.parse(req.body);
    const created = await prisma.case.create({
      data: {
        title: body.title,
        status: CaseStatus.draft,
        scenarioId: body.scenarioId ?? null
      }
    });

    // If scenario is provided, attach profileJson to PatientProfile
    if (body.scenarioId) {
      const scenario = await prisma.scenario.findUnique({ where: { id: body.scenarioId } });
      if (scenario) {
        await prisma.patientProfile.upsert({
          where: { caseId: created.id },
          create: { caseId: created.id, profileJson: scenario.profileJson },
          update: { profileJson: scenario.profileJson }
        });
      }
    }

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

/**
 * List cases (optional status filter)
 */
casesRouter.get('/', async (req, res, next) => {
  try {
    const status = req.query.status as CaseStatus | undefined;
    const cases = await prisma.case.findMany({
      where: status ? { status } : {},
      orderBy: { updatedAt: 'desc' }
    });
    res.json({ cases });
  } catch (err) {
    next(err);
  }
});

/**
 * Get a single case with answers/profile/scenario/chat
 */
casesRouter.get('/:id', async (req, res, next) => {
  try {
    const found = await prisma.case.findUnique({
      where: { id: req.params.id },
      include: {
        answers: true,
        profile: true,
        scenario: true,
        chat: { orderBy: { createdAt: 'asc' } }
      }
    });
    if (!found) return res.status(404).json({ message: 'Case not found' });
    res.json(found);
  } catch (err) {
    next(err);
  }
});

/**
 * NEW: One-call endpoint for the form UI
 * Returns everything the survey UI needs in one request.
 */
casesRouter.get('/:id/form', async (req, res, next) => {
  try {
    const found = await prisma.case.findUnique({
      where: { id: req.params.id },
      include: {
        answers: true,
        profile: true,
        scenario: true,
        chat: { orderBy: { createdAt: 'asc' } }
      }
    });

    if (!found) return res.status(404).json({ message: 'Case not found' });

    const questions = await prisma.question.findMany({
      orderBy: [{ section: 'asc' }, { id: 'asc' }]
    });

    res.json({
      case: {
        id: found.id,
        title: found.title,
        status: found.status,
        createdAt: found.createdAt,
        updatedAt: found.updatedAt,
        scenarioId: found.scenarioId
      },
      questions,
      answers: found.answers,
      scenario: found.scenario,
      profile: found.profile,
      chat: found.chat
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Save answers (upsert)
 */
casesRouter.put('/:id/answers', async (req, res, next) => {
  try {
    const body = answersSchema.parse(req.body);
    const found = await ensureCase(req.params.id);

    if (found.status === CaseStatus.submitted) {
      return res.status(400).json({ message: 'Case is submitted and locked' });
    }

    const questions = await prisma.question.findMany();
    const questionMap = new Map<string, Question>(questions.map((q: Question) => [q.id, q]));

    for (const answer of body.answers) {
      const question = questionMap.get(answer.questionId);
      if (!question) throw new ValidationError(`Question ${answer.questionId} not found`);

      const valueJson = validateAnswer(question, answer.value);

      await prisma.answer.upsert({
        where: { caseId_questionId: { caseId: req.params.id, questionId: answer.questionId } },
        create: {
          caseId: req.params.id,
          questionId: answer.questionId,
          valueJson
        },
        update: { valueJson }
      });
    }

    const savedAnswers = await prisma.answer.findMany({ where: { caseId: req.params.id } });
    res.json({ answers: savedAnswers });
  } catch (err) {
    next(err);
  }
});

/**
 * Submit case (lock)
 */
casesRouter.post('/:id/submit', async (req, res, next) => {
  try {
    await ensureCase(req.params.id);
    const updated = await prisma.case.update({
      where: { id: req.params.id },
      data: { status: CaseStatus.submitted }
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * Apply scenario (copy profileJson to PatientProfile + link scenarioId)
 */
casesRouter.post('/:id/profile/apply', async (req, res, next) => {
  try {
    const body = applyScenarioSchema.parse(req.body);
    const found = await ensureCase(req.params.id);

    const scenario = await prisma.scenario.findUnique({ where: { id: body.scenarioId } });
    if (!scenario) throw new ValidationError('Scenario not found');

    await prisma.case.update({ where: { id: found.id }, data: { scenarioId: scenario.id } });

    const profile = await prisma.patientProfile.upsert({
      where: { caseId: found.id },
      create: { caseId: found.id, profileJson: scenario.profileJson },
      update: { profileJson: scenario.profileJson }
    });

    res.json({ profile, scenario });
  } catch (err) {
    next(err);
  }
});

/**
 * Chat with AI patient
 */
casesRouter.post('/:id/chat', async (req, res, next) => {
  try {
    await limiter.consume(req.ip ?? 'unknown');
  } catch {
    return res.status(429).json({ message: 'Too many chat requests' });
  }

  try {
    const body = chatSchema.parse(req.body);
    const found = await ensureCase(req.params.id);

    const studentMessage = await prisma.chatMessage.create({
      data: { caseId: found.id, role: 'student', content: body.message }
    });

    const history = await prisma.chatMessage.findMany({
      where: { caseId: found.id },
      orderBy: { createdAt: 'asc' }
    });

    const reply = await getPatientReply({
      profileJson: found.profile?.profileJson ?? null,
      message: body.message,
      history: history.map((h: ChatMessage) => ({
        role: h.role === 'student' ? 'student' : 'patient',
        content: h.content
      }))
    });

    const patientMessage = await prisma.chatMessage.create({
      data: { caseId: found.id, role: 'patient', content: reply }
    });

    res.json({ messages: [studentMessage, patientMessage] });
  } catch (err) {
    next(err);
  }
});

/**
 * AI autofill (suggest answers)
 */
casesRouter.post('/:id/ai/autofill', async (req, res, next) => {
  try {
    const found = await ensureCase(req.params.id);

    const questions = await prisma.question.findMany();
    const chatHistory = await prisma.chatMessage.findMany({
      where: { caseId: found.id },
      orderBy: { createdAt: 'asc' }
    });

    const aiAnswers = await getAutofillAnswers({
      questions: questions.map((q: Question) => ({
        id: q.id,
        label: q.label,
        type: q.type,
        required: q.required
      })),
      profileJson: found.profile?.profileJson ?? null,
      chatHistory: chatHistory
        .filter((m: ChatMessage) => m.role !== 'system')
        .map((m: ChatMessage) => ({
          role: m.role === 'student' ? 'student' : 'patient',
          content: m.content
        }))
    });

    const questionMap = new Map<string, Question>(questions.map((q: Question) => [q.id, q]));

    for (const answer of aiAnswers) {
      const question = questionMap.get(answer.questionId);
      if (!question) continue;

      const valueJson = validateAnswer(question, answer.value);

      await prisma.answer.upsert({
        where: { caseId_questionId: { caseId: found.id, questionId: answer.questionId } },
        create: { caseId: found.id, questionId: answer.questionId, valueJson },
        update: { valueJson }
      });
    }

    const savedAnswers = await prisma.answer.findMany({ where: { caseId: found.id } });
    const coverage = computeCoverage(questions, savedAnswers);

    res.json({ answers: savedAnswers, coverage });
  } catch (err) {
    if (err instanceof ValidationError) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
});
