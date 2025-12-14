import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  // Fallback error formatting with minimal leakage
  const status = err instanceof ZodError
    ? 400
    : typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as any).status)
      : 500;
  const message = err instanceof ZodError
    ? err.errors.map((e) => e.message).join(', ')
    : typeof err === 'object' && err !== null && 'message' in err
      ? String((err as any).message)
      : 'Unexpected error';

  const body: Record<string, unknown> = { message };
  if (process.env.NODE_ENV !== 'production') {
    body.error = err;
  }

  res.status(Number.isFinite(status) ? status : 500).json(body);
}
