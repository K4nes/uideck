import { z } from "zod";

export const UuidSchema = z.uuid();

export const IsoDateStringSchema = z.iso.datetime({ offset: true });

export function NonEmptyTrimmedStringSchema(
  maxLength = 255,
  minLength = 1,
) {
  return z.string().trim().min(minLength).max(maxLength);
}
