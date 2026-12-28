import { sql } from "drizzle-orm";
import { db } from "@/db";
import { hasDatabase } from "@/features/vault/drop-store";
import { storageProvider } from "@/features/vault/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!hasDatabase()) {
    return Response.json({
      ok: true,
      mode: "local",
      storageProvider: storageProvider(),
    });
  }

  try {
    await db.execute(sql`select 1`);
    return Response.json({
      ok: true,
      mode: "postgres",
      storageProvider: storageProvider(),
    });
  } catch {
    return Response.json({ ok: false, mode: "postgres" }, { status: 500 });
  }
}
