import { z } from "zod";

const SupabasePublicEnvSchema = z.object({
  url: z.url({ message: "NEXT_PUBLIC_SUPABASE_URL must be a valid URL" }),
  anonKey: z.string().trim().min(1, {
    message:
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) is required",
  }),
});

const SupabaseAdminEnvSchema = SupabasePublicEnvSchema.extend({
  serviceRoleKey: z.string().trim().min(1, {
    message:
      "SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) is required",
  }),
});

export type SupabasePublicEnv = z.infer<typeof SupabasePublicEnvSchema>;
export type SupabaseAdminEnv = z.infer<typeof SupabaseAdminEnvSchema>;

function readPublicKey(env: NodeJS.ProcessEnv): string | undefined {
  return (
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

function readSecretKey(env: NodeJS.ProcessEnv): string | undefined {
  return (
    env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function hasSupabasePublicEnv(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL?.trim() && readPublicKey(env));
}

export function getSupabasePublicEnv(
  env: NodeJS.ProcessEnv = process.env,
): SupabasePublicEnv {
  const parsed = SupabasePublicEnvSchema.safeParse({
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: readPublicKey(env),
  });

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new Error(
      `Missing or invalid Supabase public configuration: ${details}. Copy apps/web/.env.example to apps/web/.env.local and fill in your Supabase keys.`,
    );
  }

  return parsed.data;
}

export function getSupabaseAdminEnv(
  env: NodeJS.ProcessEnv = process.env,
): SupabaseAdminEnv {
  const parsed = SupabaseAdminEnvSchema.safeParse({
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: readPublicKey(env),
    serviceRoleKey: readSecretKey(env),
  });

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new Error(
      `Missing or invalid Supabase admin configuration: ${details}.`,
    );
  }

  return parsed.data;
}
