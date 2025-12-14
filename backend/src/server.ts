import { app } from './app.js';
import { env } from './env.js';

const port = Number(env.PORT ?? '4000');

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
