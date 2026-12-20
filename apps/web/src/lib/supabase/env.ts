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

// Literal process.env reads are required so Next.js inlines NEXT_PUBLIC_* into client bundles.
function resolvePublicFields(env?: NodeJS.ProcessEnv) {
  if (env) {
    return {
      url: env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey:
        env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
        env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
    };
  }
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  };
}

function resolveSecretKey(env?: NodeJS.ProcessEnv): string | undefined {
  if (env) {
    return (
      env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    );
  }
  return (
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function hasSupabasePublicEnv(env?: NodeJS.ProcessEnv): boolean {
  const { url, anonKey } = resolvePublicFields(env);
  return Boolean(url?.trim() && anonKey);
}

export function getSupabasePublicEnv(
  env?: NodeJS.ProcessEnv,
): SupabasePublicEnv {
  const parsed = SupabasePublicEnvSchema.safeParse(resolvePublicFields(env));

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new Error(
      `Missing or invalid Supabase public configuration: ${details}. Copy apps/web/.env.example to apps/web/.env.local and fill in your Supabase keys.`,
    );
  }

  return parsed.data;
}

export function getSupabaseAdminEnv(
  env?: NodeJS.ProcessEnv,
): SupabaseAdminEnv {
  const { url, anonKey } = resolvePublicFields(env);
  const parsed = SupabaseAdminEnvSchema.safeParse({
    url,
    anonKey,
    serviceRoleKey: resolveSecretKey(env),
  });

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new Error(
      `Missing or invalid Supabase admin configuration: ${details}.`,
    );
  }

  return parsed.data;
}
