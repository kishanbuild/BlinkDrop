import { NextRequest, NextResponse } from "next/server";
import { claimDrop, findDrop, isServerGated } from "@/features/vault/drop-store";
import { createSignedObjectUrl, getLocalObject } from "@/features/vault/storage";
import { accessCookieName, verifyAccessTicket } from "@/features/access/tickets";

export const runtime = "nodejs";

function unavailable(state: string) {
  return NextResponse.json(
    { error: state === "missing" ? "This drop does not exist." : `This drop is ${state}.`, state },
    { status: state === "missing" ? 404 : 410, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{4,16}$/.test(id)) return unavailable("missing");

  const existing = await findDrop(id);
  if (!existing) return unavailable("missing");

  if (
    isServerGated(existing.accessMode) &&
    !verifyAccessTicket(request.cookies.get(accessCookieName(id))?.value, id)
  ) {
    return NextResponse.json(
      {
        error: "Verify your passkey or invited email before downloading.",
        state: "verification_required",
        accessMode: existing.accessMode,
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { drop, state } = await claimDrop(id);
  if (!drop) return unavailable(state);
  if (!drop.storagePath) return unavailable("missing");

  const policy = drop.wrappedKeyOrPolicy as { name?: unknown; type?: unknown } | null;
  const publicName = typeof policy?.name === "string" ? policy.name : "shared-file";
  const publicType = typeof policy?.type === "string" ? policy.type : "application/octet-stream";

  if (drop.storageProvider === "supabase") {
    try {
      const signed = await createSignedObjectUrl(drop.storagePath, 60);
      // Returning JSON avoids browser CORS failures on credentialed cross-origin 302 redirects.
      if (request.nextUrl.searchParams.get("mode") === "url") {
        return NextResponse.json(
          {
            downloadUrl: signed,
            name: publicName,
            type: publicType,
            accessMode: drop.accessMode,
          },
          { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
        );
      }
      return NextResponse.redirect(signed, {
        status: 302,
        headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
      });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Signed download failed." },
        { status: 503 },
      );
    }
  }

  try {
    const bytes = await getLocalObject(drop.storagePath);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "X-Blinkdrop-Name": encodeURIComponent(publicName),
        "X-Blinkdrop-Type": publicType,
        "Content-Type": "application/octet-stream",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": "attachment; filename=drop.blinkdrop",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return unavailable("missing");
  }
}
