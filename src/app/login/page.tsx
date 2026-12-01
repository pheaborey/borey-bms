import Link from "next/link";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";
import { ensureBootstrap } from "@/lib/bootstrap";
import { sessionSecret } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  let setupProblem: string | null = null;
  try {
    await ensureBootstrap();
  } catch {
    setupProblem = "The database is not ready yet.";
  }
  if (!sessionSecret()) {
    setupProblem = "The session secret is missing or shorter than 32 characters.";
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 bg-[#121816] text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1b5e4b] flex items-center justify-center font-bold">B</div>
          <div><div className="font-semibold text-lg">BoreyBMS</div><div className="text-white/60 text-sm">Trading desk</div></div>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight max-w-lg">One desk for the floor, the drawer, and the books.</h1>
          <p className="mt-4 text-white/70 max-w-lg">Purchases, the till, stock, and the people who keep a trading company moving.</p>
        </div>
        <div className="text-white/50 text-sm">Python · SQLite spirit, rebuilt for the cloud.</div>
      </div>
      <div className="flex items-center justify-center p-6 bg-[var(--bg)]">
        <div className="w-full max-w-md">
          <div className="card p-8">
            <h2 className="text-2xl font-semibold mb-1">Sign in</h2>
            <p className="text-[var(--muted)] mb-6 text-sm">Staff accounts only. Sign in to access your desk.</p>
            {setupProblem && (
              <div className="flash flash-bad mb-5 text-sm">
                <div className="font-semibold">Setup incomplete</div>
                <div className="mt-1">
                  {setupProblem}{" "}
                  <Link href="/setup" className="underline font-medium">Open setup details</Link>
                </div>
              </div>
            )}
            <LoginForm />
          </div>
          <div className="card p-5 mt-4 text-sm text-[var(--muted)]">
            <div className="font-medium text-[var(--text)] mb-1">Developer contact</div>
            <div>Mr. PHEA BOREY · +855 069563236</div>
            <a href="https://t.me/boreytechnology2" className="text-[var(--accent)]" target="_blank" rel="noopener noreferrer">t.me/boreytechnology2</a>
          </div>
        </div>
      </div>
    </div>
  );
}
