import { z } from "zod";
import { IsoDateStringSchema, UuidSchema } from "../kernel";

export const UserIdSchema = UuidSchema;

export type UserId = z.infer<typeof UserIdSchema>;

export const EmailAddressSchema = z.email();

export type EmailAddress = z.infer<typeof EmailAddressSchema>;

export const UsernameHandleSchema = z
  .string()
  .trim()
  .min(3)
  .max(32)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Username must contain lowercase letters, numbers, and single hyphens",
  );

export type UsernameHandle = z.infer<typeof UsernameHandleSchema>;

export const AuthProviderSchema = z.enum(["google", "magic_link"]);

export type AuthProvider = z.infer<typeof AuthProviderSchema>;

export const UserProfileSchema = z.object({
  id: UserIdSchema,
  username: UsernameHandleSchema,
  createdAt: IsoDateStringSchema,
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

export const MagicLinkRequestInputSchema = z.object({
  email: EmailAddressSchema,
});

export type MagicLinkRequestInput = z.infer<
  typeof MagicLinkRequestInputSchema
>;

export const UpdateUsernameInputSchema = z.object({
  username: UsernameHandleSchema,
});

export type UpdateUsernameInput = z.infer<typeof UpdateUsernameInputSchema>;

export const LoginEmailHandoffQuerySchema = z.object({
  email: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    EmailAddressSchema.optional(),
  ),
});

export type LoginEmailHandoffQuery = z.infer<
  typeof LoginEmailHandoffQuerySchema
>;
