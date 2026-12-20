import type { ZodError } from "zod";

export const DOMAIN_ERROR_CODES = [
  "VALIDATION_ERROR",
  "NOT_FOUND",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "CONFLICT",
  "RATE_LIMITED",
  "EXTERNAL_SERVICE_ERROR",
  "ENRICHMENT_FAILED",
  "TOKEN_REVOKED",
  "INTERNAL_ERROR",
] as const;

export type DomainErrorCode = (typeof DOMAIN_ERROR_CODES)[number];

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    code: DomainErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.details = details;
  }
}

export function isDomainError(value: unknown): value is DomainError {
  return value instanceof DomainError;
}

export function zodErrorToDomainError(error: ZodError): DomainError {
  const issues = error.issues.map((issue) => ({
    code: issue.code,
    path: issue.path.map((segment) => String(segment)),
    message: issue.message,
  }));

  return new DomainError("VALIDATION_ERROR", "Validation failed", {
    issues,
  });
}
