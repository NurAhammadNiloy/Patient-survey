import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
export const questionsRouter = Router();
questionsRouter.get('/', async (_req, res, next) => {
    try {
        const questions = await prisma.question.findMany({
            orderBy: { section: 'asc' }
        });
        res.json({ questions });
    }
    catch (err) {
        next(err);
    }
});
