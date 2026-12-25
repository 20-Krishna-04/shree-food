import { NextResponse } from "next/server";
import crypto from "crypto";
import { authenticateUser } from "@/lib/user-store";
import { createClient } from "@/lib/supabase/server";

function signAdminSession(): string {
  const secret = process.env.AUTH_SECRET || "shree-food-local-secret";
  return crypto.createHmac("sha256", secret).update("shree-food-admin").digest("hex");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !email.trim()) {
      return NextResponse.json({ error: "Email ID is required" }, { status: 400 });
    }
    if (!password) {
      return NextResponse.json({ error: "Password is required" }, { status: 400 });
    }

    // 1. Try real Supabase Auth first so accounts & orders persist permanently
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (!error && data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();

        return NextResponse.json({
          success: true,
          user: {
            id: data.user.id,
            full_name: profile?.full_name || data.user.user_metadata?.full_name || "Customer",
            email: profile?.email || data.user.email,
            phone: profile?.phone || data.user.user_metadata?.phone || null,
            address: profile?.address || data.user.user_metadata?.address || null,
            role: profile?.role || "customer",
            created_at: profile?.created_at || data.user.created_at,
          },
        });
      }
    } catch {
      // Fallback to local auth store below
    }

    // 2. Fallback to local store / SINGLE_ADMIN
    const authResult = authenticateUser(email, password);

    if (authResult.success && authResult.user) {
      const response = NextResponse.json({
        success: true,
        user: authResult.user,
      });

      if (authResult.user.role === "admin") {
        response.cookies.set("sf_local_admin", signAdminSession(), {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24, // 24 hours
        });
      }

      return response;
    }

    return NextResponse.json(
      { error: authResult.error || "Invalid email ID or password" },
      { status: 401 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
