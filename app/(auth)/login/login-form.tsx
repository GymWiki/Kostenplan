"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthFormState } from "@/app/lib/actions/auth";
import { GoogleSignInButton } from "@/app/components/auth/google-signin-button";
import { Button } from "@/app/components/shadcn/button";
import { Input, PasswordInput } from "@/app/components/shadcn/input";
import { Label } from "@/app/components/shadcn/label";

export function LoginForm({ volgende }: { volgende?: string }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    loginAction,
    null
  );

  return (
    <div className="flex flex-col gap-4">
      <GoogleSignInButton volgende={volgende} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <div className="h-px flex-1 bg-border" />
        of
        <div className="h-px flex-1 bg-border" />
      </div>
      <form action={formAction} className="flex flex-col gap-4">
        {volgende && <input type="hidden" name="next" value={volgende} />}
        {state?.error && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {state.error}
          </p>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">E-mailadres</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="jij@jouwbedrijf.nl"
            required
          />
          {state?.fieldErrors?.email && (
            <p className="text-sm text-destructive">{state.fieldErrors.email}</p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Wachtwoord</Label>
            <Link href="/wachtwoord-vergeten" className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
              Wachtwoord vergeten?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
          />
          {state?.fieldErrors?.password && (
            <p className="text-sm text-destructive">
              {state.fieldErrors.password}
            </p>
          )}
        </div>
        <Button type="submit" disabled={pending} className="mt-2 min-h-11 w-full">
          {pending ? "Bezig met inloggen…" : "Inloggen"}
        </Button>
      </form>
    </div>
  );
}
