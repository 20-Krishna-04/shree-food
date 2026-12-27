import crypto from "crypto";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export function hasValidLocalAdminCookie(): boolean {
  const token = cookies().get("sf_local_admin")?.value;
  if (!token) return false;
  const secret = process.env.AUTH_SECRET || "shree-food-local-secret";
  const expected = crypto
    .createHmac("sha256", secret)
    .update("shree-food-admin")
    .digest("hex");
  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expected);
  if (tokenBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(tokenBuf, expectedBuf);
}

export async function verifyAdminRequest(): Promise<{
  authorized: boolean;
  isSupabaseAdmin: boolean;
}> {
  let isSupabaseAdmin = false;
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      isSupabaseAdmin = profile?.role === "admin";
    }
  } catch {
    // Ignore transient auth lookup error
  }

  const isLocalAdmin = hasValidLocalAdminCookie();
  return {
    authorized: isSupabaseAdmin || isLocalAdmin,
    isSupabaseAdmin,
  };
}
