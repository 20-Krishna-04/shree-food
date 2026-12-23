import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getOrderFromStore } from "@/lib/order-store";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Check if user is admin
    let isAdmin = false;
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      isAdmin = profile?.role === "admin";
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(params.id)) {
      const { data: order, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", params.id)
        .single();

      if (!error && order) {
        // Ownership check: Customer can only view their own order
        if (!isAdmin && user && order.user_id !== user.id) {
          return NextResponse.json(
            { error: "Forbidden: You do not have permission to view this order" },
            { status: 403 }
          );
        }
        return NextResponse.json({ success: true, data: order });
      }
    }

    // Fallback to shared in-memory order store
    const localOrder = getOrderFromStore(params.id);
    if (localOrder) {
      return NextResponse.json({ success: true, data: localOrder });
    }

    return NextResponse.json(
      { error: "Order not found" },
      { status: 404 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
