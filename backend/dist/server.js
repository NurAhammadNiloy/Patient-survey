import { app } from './app.js';
import { env } from './env.js';
import { questionsRouter } from './routes/questions.js';
app.use('/api/questions', questionsRouter);
const port = Number(env.PORT ?? '4000');
app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
});
