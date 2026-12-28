import { hasDatabase } from "@/features/vault/drop-store";
import { storageProvider } from "@/features/vault/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    {
      passkeys:
        process.env.NEXT_PUBLIC_ENABLE_WEBAUTHN_GATING === "true" &&
        Boolean(
          process.env.WEBAUTHN_RP_ID &&
            process.env.WEBAUTHN_ORIGIN &&
            process.env.ACCESS_TOKEN_SECRET,
        ),
      invites:
        process.env.NEXT_PUBLIC_ENABLE_EMAIL_INVITES === "true" &&
        Boolean(
          process.env.RESEND_API_KEY &&
            process.env.INVITE_FROM_EMAIL &&
            process.env.ACCESS_TOKEN_SECRET,
        ),
      database: hasDatabase() ? "postgres" : "local",
      storageProvider: storageProvider(),
      realtime: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      ),
      turn: Boolean(
        process.env.NEXT_PUBLIC_TURN_URLS &&
          process.env.TURN_USERNAME &&
          process.env.TURN_CREDENTIAL,
      ),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
