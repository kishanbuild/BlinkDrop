import { findDrop, publicDropState } from "@/features/vault/drop-store";
import { storageProvider } from "@/features/vault/storage";

export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const drop = await findDrop(id);
  if (!drop) return Response.json({ error: "Drop not found.", state: "missing" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  return Response.json({ ...publicDropState(drop), storageProvider: storageProvider() }, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
