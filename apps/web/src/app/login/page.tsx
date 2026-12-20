import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  LoginSplitScreen,
  mapAuthErrorParam,
  parseInitialEmailParam,
  sanitizeNextPath,
} from "@/features/auth";
import {
  createSupabaseServerClient,
  hasSupabasePublicEnv,
} from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Sign in — UIDeck",
};

interface LoginSearchParams {
  email?: string | string[];
  next?: string | string[];
  error?: string | string[];
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeNextPath(firstParam(params.next));

  if (hasSupabasePublicEnv()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect(nextPath);
    }
  }

  const initialEmail = parseInitialEmailParam(firstParam(params.email));
  const initialError = mapAuthErrorParam(firstParam(params.error));

  return (
    <LoginSplitScreen
      initialEmail={initialEmail}
      nextPath={nextPath}
      initialError={initialError}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  return (
    <Suspense
      fallback={<div className="min-h-dvh w-full bg-surface dark:bg-[#0C0C0E]" aria-busy="true" />}
    >
      <LoginGate searchParams={searchParams} />
    </Suspense>
  );
}
