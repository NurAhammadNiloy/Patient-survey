import OpenAI from 'openai';
import { z } from 'zod';

import { env } from '../env.js';
import { ValidationError } from './validation.js';

const autofillSchema = z.array(
  z.object({
    questionId: z.string(),
    value: z.any().nullable()
  })
);

function getClient() {
  if (!env.OPENAI_API_KEY) {
    throw new ValidationError('OPENAI_API_KEY is not set');
  }
  return new OpenAI({ apiKey: env.OPENAI_API_KEY });
}

export async function getPatientReply(params: {
  profileJson: string | null;
  message: string;
  history: Array<{ role: 'student' | 'patient'; content: string }>;
}) {
  const client = getClient();
  const profile = params.profileJson ?? 'Unknown patient';
  const historyMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = params.history.map((m) => ({
    role: m.role === 'student' ? 'user' : 'assistant',
    content: m.content
  }));

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content:
        'Act like a pre-op surgical patient. Use ONLY patient profile facts. If unknown, reply with "I\'m not sure." Keep answers short and realistic. Do not provide medical advice, diagnosis, or treatment. Do not mention you are an AI or model.'
    },
    {
      role: 'system',
      content: `Patient profile (only use these facts): ${profile}`
    },
    ...historyMessages,
    { role: 'user', content: params.message }
  ];

  const completion = await client.chat.completions.create({
    model: env.OPENAI_MODEL,
    messages,
    temperature: 0.5,
    max_tokens: 256
  });

  return completion.choices[0]?.message?.content?.trim() ?? "I'm not sure.";
}

export async function getAutofillAnswers(params: {
  questions: Array<{ id: string; label: string; type: string; required: boolean }>;
  profileJson: string | null;
  chatHistory: Array<{ role: 'student' | 'patient'; content: string }>;
}) {
  const client = getClient();
  const prompt = `Use patient profile and chat to propose survey answers. Respond with JSON ONLY.
Questions: ${JSON.stringify(params.questions)}
Patient profile: ${params.profileJson ?? 'unknown'}
Chat history: ${JSON.stringify(params.chatHistory)}
Return JSON array: [{ "questionId": "...", "value": <typed|null> }]. Use null if unknown. No extra text.`;

  const completion = await client.chat.completions.create({
    model: env.OPENAI_MODEL,
    messages: [
      {
        role: 'system',
        content:
          'You fill structured survey answers for anaesthesia nursing. Output strictly JSON array of {"questionId","value"}. Use null if unknown. Do not add commentary.'
      },
      { role: 'user', content: prompt }
    ],
    temperature: 0
  });

  const raw = completion.choices[0]?.message?.content ?? '[]';
  const jsonText = extractJson(raw);
  const parsed = autofillSchema.parse(JSON.parse(jsonText));
  return parsed;
}

function extractJson(raw: string) {
  const match = raw.match(/\[.*\]/s);
  if (match) return match[0];
  return raw;
}
