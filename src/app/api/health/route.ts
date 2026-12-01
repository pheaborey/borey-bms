import { inspectDeployment } from "@/lib/diagnostics";

export const dynamic = "force-dynamic";

export async function GET() {
  const report = await inspectDeployment();
  return Response.json(report, {
    status: report.ok ? 200 : 503,
    headers: { "cache-control": "no-store" },
  });
}
