import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle } from "@/components/layout/PageTitle";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Save More" },
      { name: "description", content: "Sign in or create a free account to save offers, follow experts and add your bank cards." },
      { property: "og:title", content: "Sign in — Save More" },
      { property: "og:description", content: "Create a free account to save offers and add your cards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    if (user) navigate({ to: "/account", replace: true });
  }, [user, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: name } },
        });
        if (error) throw error;
        if (!data.session) setSent("We sent a confirmation link to your email. Open it to finish creating your account.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent("Check your email for a link to set a new password.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const social = async (provider: "google" | "lovable") => {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) toast.error("Sign-in didn't finish. Please try again.");
  };

  return (
    <div className="mx-auto max-w-md px-5 pt-5 md:pt-14">
      <PageTitle eyebrow="Save More" title={mode === "signup" ? "Create account" : mode === "forgot" ? "Reset password" : "Sign in"} />

      {sent ? (
        <div className="mt-8 rounded-3xl bg-secondary p-6 text-center">
          <p className="font-display text-lg font-bold">Check your inbox</p>
          <p className="mt-2 text-sm text-muted-foreground">{sent}</p>
          <Button variant="outline" className="mt-5 rounded-full" onClick={() => { setSent(null); setMode("signin"); }}>Back to sign in</Button>
        </div>
      ) : (
        <>
          {mode !== "forgot" && (
            <div className="mt-8 grid gap-3">
              <button
                type="button"
                onClick={() => social("google")}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-full border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F]"
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                Continue with Google
              </button>
              <Button type="button" variant="outline" className="h-11 rounded-full" onClick={() => social("lovable")}>
                <LovableMark className="size-[18px]" />
                Continue with Lovable
              </Button>
              <p className="my-1 text-center text-xs text-muted-foreground">or use your email</p>
            </div>
          )}

          <form onSubmit={submit} className="mt-4 grid gap-4">
            {mode === "signup" && (
              <div className="grid gap-1.5">
                <Label htmlFor="name">Your name</Label>
                <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-full px-4" />
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 rounded-full px-4" />
            </div>
            {mode !== "forgot" && (
              <div className="grid gap-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 rounded-full px-4" />
              </div>
            )}
            <Button type="submit" disabled={busy} className="h-11 rounded-full">
              {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
            </Button>
          </form>

          <div className="mt-5 flex flex-col items-center gap-2 text-sm">
            {mode === "signin" && (
              <>
                <button type="button" className="font-semibold underline-offset-2 hover:underline" onClick={() => setMode("signup")}>New here? Create an account</button>
                <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => setMode("forgot")}>Forgot password?</button>
              </>
            )}
            {mode !== "signin" && (
              <button type="button" className="font-semibold underline-offset-2 hover:underline" onClick={() => setMode("signin")}>Already have an account? Sign in</button>
            )}
          </div>
          <p className="mt-8 rounded-2xl bg-secondary p-4 text-center text-sm text-muted-foreground">
            Are you a business or bank? To partner with us and request a publisher account, email{" "}
            <a href="mailto:savemorebdofficial@gmail.com" className="font-semibold text-foreground underline underline-offset-2">savemorebdofficial@gmail.com</a>.
          </p>
        </>
      )}
    </div>
  );
}
