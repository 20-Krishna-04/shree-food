import { NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

const globalForKitchen = globalThis as unknown as {
  kitchenIsOpen?: boolean;
};

function hasValidLocalAdminCookie(): boolean {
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

export async function GET() {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("kitchen_settings")
      .select("is_open, updated_at")
      .eq("id", 1)
      .single();

    if (!error && data) {
      globalForKitchen.kitchenIsOpen = Boolean(data.is_open);
      return NextResponse.json({
        success: true,
        is_open: Boolean(data.is_open),
        updated_at: data.updated_at,
      });
    }
  } catch {
    // Fallback to in-memory status
  }

  return NextResponse.json({
    success: true,
    is_open: globalForKitchen.kitchenIsOpen ?? true,
  });
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const isOpen = Boolean(body.is_open);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let isAdmin = false;
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      isAdmin = profile?.role === "admin";
    }

    const isLocalAdmin = hasValidLocalAdminCookie();
    if (!isAdmin && !isLocalAdmin) {
      return NextResponse.json(
        { error: "Forbidden: Only administrators can update kitchen status." },
        { status: 403 }
      );
    }

    globalForKitchen.kitchenIsOpen = isOpen;

    if (isAdmin) {
      const { data, error } = await supabase
        .from("kitchen_settings")
        .upsert({
          id: 1,
          is_open: isOpen,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        is_open: Boolean(data.is_open),
        updated_at: data.updated_at,
      });
    }

    return NextResponse.json({
      success: true,
      is_open: isOpen,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
