import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './env.js';
import { errorHandler } from './middleware/error-handler.js';
import { apiRouter } from './routes/index.js';
import { questionsRouter } from './routes/questions.js';
export const app = express();
app.use(cors({
    origin: env.FRONTEND_ORIGIN ?? '*',
    credentials: true
}));
app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
// ✅ add questions endpoint
app.use('/api/questions', questionsRouter);
// existing API router
app.use('/api', apiRouter);
app.use((_req, res) => {
    res.status(404).json({ message: 'Not found' });
});
app.use(errorHandler);
