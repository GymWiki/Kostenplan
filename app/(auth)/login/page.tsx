import Link from "next/link";
import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/app/components/shadcn/card";
import { veiligVolgende } from "@/app/lib/volgende";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Inloggen",
  description: "Log in bij Kostenplan om je offertecalculator, catalogus en aanvragen te beheren.",
  alternates: { canonical: "/login" },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const volgende = veiligVolgende(next, "") || undefined;

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle as="h1" className="text-xl">Welkom terug</CardTitle>
        <CardDescription>
          Log in om je rekentool te beheren.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error === "google-mislukt" && (
          <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            Inloggen met Google is niet gelukt. Probeer het opnieuw of log in met je
            e-mailadres en wachtwoord.
          </p>
        )}
        <LoginForm volgende={volgende} />
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Nog geen account?{" "}
          <Link href={volgende ? `/registreren?next=${encodeURIComponent(volgende)}` : "/registreren"} className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">
            Registreer je bedrijf
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
