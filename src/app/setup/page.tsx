import Link from "next/link";
import { inspectDeployment } from "@/lib/diagnostics";
import { DB_URL_ENV_NAMES, SECRET_ENV_NAMES } from "@/lib/env";

export const dynamic = "force-dynamic";

function Check({ ok, title, detail }: { ok: boolean; title: string; detail?: string }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-[var(--border)] last:border-0">
      <span className={`badge ${ok ? "badge-active" : "badge-low"} shrink-0`}>{ok ? "OK" : "FAIL"}</span>
      <div className="min-w-0">
        <div className="font-medium">{title}</div>
        {detail && <div className="text-sm text-[var(--muted)] break-words">{detail}</div>}
      </div>
    </div>
  );
}

export default async function SetupPage() {
  const report = await inspectDeployment();
  const { env, database } = report;

  return (
    <div className="min-h-screen p-4 sm:p-8">
      <div className="mx-auto w-full max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#1b5e4b] text-white flex items-center justify-center font-bold">B</div>
          <div>
            <div className="font-semibold text-lg">BoreyBMS setup check</div>
            <div className="text-sm text-[var(--muted)]">Deployment diagnostics for {env.environment}</div>
          </div>
        </div>

        <div className={`card p-5 mb-4 ${report.ok ? "" : "border-[var(--danger)]"}`}>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="text-lg font-semibold">
                {report.ok ? "Everything is ready" : "The app is not fully configured"}
              </div>
              <p className="text-sm text-[var(--muted)] mt-1">
                {report.ok
                  ? "The database and session secrets are working. You can sign in."
                  : "Fix the failed checks below in your Vercel project, then redeploy."}
              </p>
            </div>
            <div className="flex gap-2">
              <Link className="btn" href="/setup">Re-check</Link>
              {report.ok && <Link className="btn btn-primary" href="/login">Sign in</Link>}
            </div>
          </div>
        </div>

        <div className="card p-5 mb-4">
          <div className="font-semibold mb-1">Checks</div>
          <Check ok={env.database.configured} title="Database connection string" detail={env.database.configured ? `Found in ${env.database.key}` : `None of these are set: ${DB_URL_ENV_NAMES.join(", ")}`} />
          <Check ok={database.reachable} title="Database is reachable" detail={database.reachable ? "Connected to Neon Postgres" : "The connection could not be opened"} />
          <Check ok={database.bootstrapped} title="Tables are created" detail={database.bootstrapped ? `Ready — ${database.stores ?? 0} store(s), ${database.users ?? 0} user(s)` : "Bootstrap did not finish"} />
          <Check
            ok={env.sessionSecret.valid}
            title="Session secret"
            detail={env.sessionSecret.key
              ? `${env.sessionSecret.key} is ${env.sessionSecret.length} characters${env.sessionSecret.valid ? "" : " (must be at least 32)"}`
              : `Set one of ${SECRET_ENV_NAMES.join(", ")} (at least 32 characters)`}
          />
        </div>

        {!report.ok && (
          <>
            <div className="card p-5 mb-4">
              <div className="font-semibold mb-2">How to fix it</div>
              <ol className="list-decimal pl-5 space-y-2 text-sm">
                <li>Open your Vercel project → <strong>Settings</strong> → <strong>Environment Variables</strong>.</li>
                {!env.database.configured && (
                  <li>Add <code className="font-mono">DATABASE_URL</code> with your Neon Postgres connection string (Neon dashboard → Connect → copy the pooled connection string).</li>
                )}
                {env.database.configured && (!database.reachable || !database.bootstrapped) && (
                  <li>Check the database itself: open the Neon dashboard, make sure the project is awake, and confirm the connection string is for an existing branch/database.</li>
                )}
                {!env.sessionSecret.valid && (
                  <li>Add <code className="font-mono">SESSION_SECRET</code> with any random text of 32+ characters (changing it later signs everyone out).</li>
                )}
                <li>Make sure the variables are enabled for the <strong>Production</strong> environment (Vercel does not apply new variables to existing deployments).</li>
                <li>Redeploy the project (Deployments → ⋯ → Redeploy), then reload this page.</li>
              </ol>
            </div>

            {database.error && (
              <div className="card p-5 mb-4">
                <div className="font-semibold mb-2">Error detail</div>
                <pre className="text-xs whitespace-pre-wrap break-words bg-[var(--muted-bg)] rounded-lg p-3 overflow-x-auto">{database.error}</pre>
              </div>
            )}
          </>
        )}

        <div className="card p-5 mb-4">
          <div className="font-semibold mb-2">Accepted environment variables</div>
          <div className="text-sm text-[var(--muted)] space-y-1">
            <div><strong>Database:</strong> {DB_URL_ENV_NAMES.join(", ")}</div>
            <div><strong>Session secret:</strong> {SECRET_ENV_NAMES.join(", ")}</div>
            <div><strong>First-run admin (optional):</strong> BMS_ADMIN_USERNAME, BMS_ADMIN_PASSWORD, BMS_ADMIN_NAME</div>
          </div>
        </div>

        <div className="text-xs text-[var(--muted)] flex flex-wrap gap-3">
          <Link className="underline" href="/api/health">Raw JSON diagnostics</Link>
          <Link className="underline" href="/login">Back to sign in</Link>
          <span>Checked at {report.checkedAt}</span>
        </div>
      </div>
    </div>
  );
}
