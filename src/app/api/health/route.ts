import { sql } from "drizzle-orm";
import { db } from "@/db";
import { hasDatabase } from "@/features/vault/drop-store";
import { isServerlessReadOnly, storageProvider } from "@/features/vault/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const provider = storageProvider();
  if (!hasDatabase()) {
    if (isServerlessReadOnly()) {
      return Response.json(
        {
          ok: false,
          mode: "unconfigured",
          storageProvider: provider,
          error: "DATABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required on serverless deployments.",
        },
        { status: 503 },
      );
    }
    return Response.json({
      ok: true,
      mode: "local",
      storageProvider: provider,
    });
  }

  try {
    await db.execute(sql`select 1`);
    return Response.json({
      ok: provider === "supabase" || !isServerlessReadOnly(),
      mode: "postgres",
      storageProvider: provider,
    });
  } catch (error) {
    const cause =
      error && typeof error === "object" && "cause" in error && error.cause && typeof error.cause === "object"
        ? (error.cause as { code?: unknown; message?: unknown; errno?: unknown })
        : undefined;
    const directCode =
      error && typeof error === "object" && "code" in error && typeof error.code === "string"
        ? error.code
        : undefined;
    const code =
      (typeof cause?.code === "string" && cause.code) ||
      directCode ||
      "DB_CONNECT_FAILED";
    const safeHint =
      typeof cause?.message === "string"
        ? cause.message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]").slice(0, 140)
        : undefined;
    console.error("Health check DB error:", code, safeHint ?? "");
    return Response.json(
      { ok: false, mode: "postgres", storageProvider: provider, errorCode: code, hint: safeHint },
      { status: 500 },
    );
  }
}
