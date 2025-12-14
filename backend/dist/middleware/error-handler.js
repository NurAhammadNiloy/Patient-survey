import { ZodError } from 'zod';
export function errorHandler(err, _req, res, _next) {
    // Fallback error formatting with minimal leakage
    const status = err instanceof ZodError
        ? 400
        : typeof err === 'object' && err !== null && 'status' in err
            ? Number(err.status)
            : 500;
    const message = err instanceof ZodError
        ? err.errors.map((e) => e.message).join(', ')
        : typeof err === 'object' && err !== null && 'message' in err
            ? String(err.message)
            : 'Unexpected error';
    const body = { message };
    if (process.env.NODE_ENV !== 'production') {
        body.error = err;
    }
    res.status(Number.isFinite(status) ? status : 500).json(body);
}
