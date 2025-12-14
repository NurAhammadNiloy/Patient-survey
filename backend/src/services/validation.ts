import { QuestionType } from '@prisma/client';
import type { Prisma } from '@prisma/client';

type Question = Prisma.QuestionGetPayload<{}>;

class ValidationError extends Error {
  status = 400;
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new ValidationError(message);
}

function validateSingleChoice(question: Question, value: unknown) {
  assert(typeof value === 'string', `Question ${question.id} expects a string option`);
  const options = question.optionsJson ? (JSON.parse(question.optionsJson) as string[]) : [];
  assert(options.includes(value), `Question ${question.id} value must be one of the provided options`);
}

function validateMultiChoice(question: Question, value: unknown) {
  assert(Array.isArray(value), `Question ${question.id} expects an array of options`);
  const options = question.optionsJson ? (JSON.parse(question.optionsJson) as string[]) : [];
  (value as unknown[]).forEach((item) => {
    assert(typeof item === 'string', `Question ${question.id} options must be strings`);
    assert(options.includes(item as string), `Question ${question.id} option ${item} is invalid`);
  });
}

export function validateAnswer(question: Question, value: unknown) {
  if (value === null || value === undefined) {
    return JSON.stringify(null);
  }

  switch (question.type) {
    case QuestionType.text:
      assert(typeof value === 'string', `Question ${question.id} expects text`);
      return JSON.stringify(value);
    case QuestionType.number:
      assert(typeof value === 'number', `Question ${question.id} expects number`);
      return JSON.stringify(value);
    case QuestionType.boolean:
      assert(typeof value === 'boolean', `Question ${question.id} expects boolean`);
      return JSON.stringify(value);
    case QuestionType.single_choice:
      validateSingleChoice(question, value);
      return JSON.stringify(value);
    case QuestionType.multi_choice:
      validateMultiChoice(question, value);
      return JSON.stringify(value);
    case QuestionType.datetime:
      assert(typeof value === 'string', `Question ${question.id} expects ISO datetime string`);
      assert(!Number.isNaN(Date.parse(value)), `Question ${question.id} datetime is invalid`);
      return JSON.stringify(value);
    default:
      throw new ValidationError(`Unsupported question type for ${question.id}`);
  }
}

export { ValidationError };
