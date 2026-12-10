export class AppError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}
export const notFound = (what = "Resource") => new AppError(404, "not_found", `${what} not found`);
export const badRequest = (msg: string, details?: unknown) => new AppError(400, "bad_request", msg, details);
export const unauthorized = () => new AppError(401, "unauthorized", "Please sign in");
export const tooMany = (msg = "Too many requests. Please try again shortly.") => new AppError(429, "rate_limited", msg);
export const conflict = (msg: string) => new AppError(409, "conflict", msg);
