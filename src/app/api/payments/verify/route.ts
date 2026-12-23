import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { paymentVerifySchema } from "@/lib/validations";
import {
  isRazorpayConfigured,
  verifyPaymentSignature,
} from "@/lib/payments/razorpay";
import { updateOrderPaymentInStore } from "@/lib/order-store";

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const validation = paymentVerifySchema.safeParse(json);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const {
      order_id,
      provider_payment_id,
      provider_order_id,
      signature,
      is_simulation,
      payment_method,
    } = validation.data;

    let isVerified = false;
    let paymentProvider = "razorpay";
    let targetPaymentStatus: "paid" | "pending" = "paid";

    if (payment_method === "cod") {
      // Cash on Delivery — order confirmed, payment stays pending until delivered
      isVerified = true;
      paymentProvider = "cash_on_delivery";
      targetPaymentStatus = "pending";
    } else if (payment_method === "upi") {
      // Manual UPI QR payment — customer confirms transfer (owner checks UPI app)
      isVerified = true;
      paymentProvider = "upi_manual";
      targetPaymentStatus = "paid";
    } else if (is_simulation) {
      // Explicitly labeled development simulation
      isVerified = true;
      paymentProvider = "development_simulation";
    } else if (isRazorpayConfigured()) {
      if (!provider_order_id || !provider_payment_id || !signature) {
        return NextResponse.json(
          { error: "Missing required Razorpay verification credentials" },
          { status: 400 }
        );
      }
      isVerified = verifyPaymentSignature(
        provider_order_id,
        provider_payment_id,
        signature
      );
      if (!isVerified) {
        return NextResponse.json(
          { error: "Invalid payment signature. Payment verification failed." },
          { status: 400 }
        );
      }
    } else {
      // If Razorpay keys are not configured, only simulated verification can proceed
      return NextResponse.json(
        {
          error:
            "Razorpay credentials are not configured. Use explicit development simulation mode.",
        },
        { status: 400 }
      );
    }

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id || "u1111111-1111-1111-1111-111111111111";

    // 1. Update shared in-memory order store immediately if present
    updateOrderPaymentInStore(order_id, targetPaymentStatus);

    // 2. Update Supabase only when order_id is a valid UUID
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(order_id);
    if (isUuid && user) {
      let orderAmount = 0;
      try {
        const { data: order } = await supabase
          .from("orders")
          .select("total_amount")
          .eq("id", order_id)
          .single();
        if (order) {
          orderAmount = Number(order.total_amount);
        }
      } catch {
        // Demo order
      }

      try {
        await supabase
          .from("orders")
          .update({
            payment_status: targetPaymentStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("id", order_id);

        await supabase.from("payments").insert({
          order_id,
          user_id: userId,
          payment_provider: paymentProvider,
          provider_payment_id: provider_payment_id || `${paymentProvider}_${Date.now()}`,
          provider_order_id: provider_order_id || `ord_${Date.now()}`,
          signature: signature || null,
          amount: orderAmount,
          currency: "INR",
          payment_status: targetPaymentStatus,
          verified_at: targetPaymentStatus === "paid" ? new Date().toISOString() : null,
        });
      } catch (dbErr) {
        console.warn("Supabase payment update fallback:", dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      message:
        payment_method === "cod"
          ? "Order confirmed with Cash on Delivery."
          : "Payment confirmation received for your order.",
      order_id,
      payment_status: targetPaymentStatus,
      payment_method: payment_method || (is_simulation ? "upi" : "razorpay"),
      is_simulation,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    console.error("Payment verification failed:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
