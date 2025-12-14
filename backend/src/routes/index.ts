import { Router } from 'express';

import { casesRouter } from './cases.js';
import { questionsRouter } from './questions.js';
import { scenariosRouter } from './scenarios.js';

export const apiRouter = Router();

apiRouter.use('/questions', questionsRouter);
apiRouter.use('/cases', casesRouter);
apiRouter.use('/scenarios', scenariosRouter);
