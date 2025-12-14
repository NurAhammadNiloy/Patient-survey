import dotenv from 'dotenv';
import { z } from 'zod';
dotenv.config();
const envSchema = z.object({
    PORT: z.string().default('4000'),
    DATABASE_URL: z.string().optional(),
    FRONTEND_ORIGIN: z.string().optional(),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().default('gpt-4o-mini')
});
export const env = envSchema.parse(process.env);
