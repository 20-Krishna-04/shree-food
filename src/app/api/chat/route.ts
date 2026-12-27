import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { MOCK_PRODUCTS } from "@/lib/mock-data";
import { getOrderFromStore, getOrdersFromStore } from "@/lib/order-store";
import { formatCurrency } from "@/lib/utils";

interface ProductSummary {
  name: string;
  price: number;
  is_available: boolean;
}

interface OrderSummary {
  id: string;
  order_status: string;
  payment_status: string;
  total_amount: number;
}

const KITCHEN_PHONE = "9284366544";
const KITCHEN_EMAIL = "shrifood1983@gmail.com";
const KITCHEN_ADDRESS = "Shivane, Pune - 411023";
const KITCHEN_HOURS = "11:00 AM — 11:00 PM (Mon–Sun)";
const UPI_ID = process.env.NEXT_PUBLIC_UPI_ID || "9284366544@ybl";

function isMarathiText(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function formatStatusLabel(status: string): string {
  switch (status) {
    case "pending":
      return "Pending (Waiting for kitchen)";
    case "in_process":
      return "In Process (Being prepared)";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

function buildFaqReply(
  message: string,
  products: ProductSummary[],
  isOpen: boolean,
  matchedOrder: OrderSummary | null,
  latestUserOrders: OrderSummary[]
): string {
  const q = message.toLowerCase().trim();
  const mr = isMarathiText(message);

  // 1. Order status lookup
  if (matchedOrder) {
    return mr
      ? `ऑर्डर #${matchedOrder.id.slice(0, 16)}\n• स्थिती: ${formatStatusLabel(matchedOrder.order_status)}\n• पेमेंट: ${matchedOrder.payment_status.toUpperCase()}\n• रक्कम: ${formatCurrency(matchedOrder.total_amount)}\n\nअधिक मदतीसाठी कॉल/WhatsApp करा: ${KITCHEN_PHONE}`
      : `Order #${matchedOrder.id.slice(0, 16)}\n• Status: ${formatStatusLabel(matchedOrder.order_status)}\n• Payment: ${matchedOrder.payment_status.toUpperCase()}\n• Total: ${formatCurrency(matchedOrder.total_amount)}\n\nNeed help with this order? Call or WhatsApp ${KITCHEN_PHONE}.`;
  }

  if (
    q.includes("order") ||
    q.includes("track") ||
    q.includes("status") ||
    q.includes("ऑर्डर") ||
    q.includes("स्टेटस")
  ) {
    if (latestUserOrders.length > 0) {
      const latest = latestUserOrders[0];
      return mr
        ? `तुमची शेवटची ऑर्डर #${latest.id.slice(0, 16)}:\n• स्थिती: ${formatStatusLabel(latest.order_status)}\n• पेमेंट: ${latest.payment_status.toUpperCase()}\n• एकूण रक्कम: ${formatCurrency(latest.total_amount)}\n\nतुमच्या सर्व ऑर्डर्स पाहण्यासाठी "My Orders" वर क्लिक करा.`
        : `Your latest order #${latest.id.slice(0, 16)}:\n• Status: ${formatStatusLabel(latest.order_status)}\n• Payment: ${latest.payment_status.toUpperCase()}\n• Total: ${formatCurrency(latest.total_amount)}\n\nYou can also view all orders in My Orders.`;
    }
    return mr
      ? `तुमची ऑर्डर ट्रॅक करण्यासाठी कृपया तुमचा **Order ID** येथे पाठवा (उदा. \`ord-...\`) किंवा लॉग इन करून **My Orders** पान पहा.\nमदतीसाठी कॉल/WhatsApp करा: ${KITCHEN_PHONE}`
      : `To track your order, paste your **Order ID** here (e.g. \`ord-...\`) or sign in and check **My Orders**.\nFor quick updates, call or WhatsApp us at ${KITCHEN_PHONE}.`;
  }

  // 2. Kitchen OPEN / CLOSED status & hours
  if (
    q.includes("open") ||
    q.includes("close") ||
    q.includes("hour") ||
    q.includes("time") ||
    q.includes("timing") ||
    q.includes("वेळ") ||
    q.includes("उघड") ||
    q.includes("बंद") ||
    q.includes("चालू")
  ) {
    if (mr) {
      return isOpen
        ? `होय! श्री फूड किचन सध्या **चालू (OPEN)** आहे आणि ऑर्डर्स घेत आहे! 🍲\nवेळ: ${KITCHEN_HOURS}\nपत्ता: ${KITCHEN_ADDRESS}`
        : `सध्या श्री फूड किचन **बंद (CLOSED)** आहे.\nवेळ: ${KITCHEN_HOURS}\nअधिक माहितीसाठी WhatsApp/कॉल करा: ${KITCHEN_PHONE}`;
    }
    return isOpen
      ? `Yes! Shree Food kitchen is currently **OPEN & taking orders**! 🍲\nHours: ${KITCHEN_HOURS}\nLocation: ${KITCHEN_ADDRESS}`
      : `Shree Food kitchen is currently **CLOSED**.\nRegular Hours: ${KITCHEN_HOURS}\nFeel free to WhatsApp/call us for advance orders: ${KITCHEN_PHONE}`;
  }

  // 3. Menu & Prices
  if (
    q.includes("menu") ||
    q.includes("price") ||
    q.includes("dish") ||
    q.includes("food") ||
    q.includes("biryani") ||
    q.includes("pulao") ||
    q.includes("pav bhaji") ||
    q.includes("gulab") ||
    q.includes("vada") ||
    q.includes("puran") ||
    q.includes("मेनू") ||
    q.includes("दर") ||
    q.includes("किंमत") ||
    q.includes("पदार्थ")
  ) {
    const lines = products.map((p) => {
      const avail = p.is_available ? "" : mr ? " (सध्या उपलब्ध नाही)" : " (Sold out)";
      return `• ${p.name} — ${formatCurrency(p.price)}${avail}`;
    });
    return mr
      ? `श्री फूड आजचा मेनू (१००% शुद्ध शाकाहारी):\n${lines.join("\n")}`
      : `Here is our fresh Shree Food menu (100% Pure Veg):\n${lines.join("\n")}`;
  }

  // 4. Payments (UPI / COD)
  if (
    q.includes("pay") ||
    q.includes("upi") ||
    q.includes("qr") ||
    q.includes("phonepe") ||
    q.includes("gpay") ||
    q.includes("cod") ||
    q.includes("cash") ||
    q.includes("पेमेंट") ||
    q.includes("कॅश")
  ) {
    return mr
      ? `आम्ही दोन्ही पेमेंट पर्याय स्वीकारतो:\n• **UPI / PhonePe QR:** \`${UPI_ID}\` (GPay, PhonePe, Paytm, BHIM)\n• **Cash on Delivery (COD):** डिलिव्हरीच्या वेळी रोख किंवा UPI ने पैसे द्या.\n\nपेमेंटचा स्क्रीनशॉट WhatsApp वर पाठवू शकता: ${KITCHEN_PHONE}`
      : `We accept both payment options:\n• **UPI / PhonePe QR:** \`${UPI_ID}\` (GPay, PhonePe, Paytm, BHIM)\n• **Cash on Delivery (COD):** Pay cash or UPI when your food arrives.\n\nYou can share your payment screenshot on WhatsApp: ${KITCHEN_PHONE}`;
  }

  // 5. Party / Bulk Orders
  if (
    q.includes("party") ||
    q.includes("bulk") ||
    q.includes("birthday") ||
    q.includes("catering") ||
    q.includes("event") ||
    q.includes("पार्टी") ||
    q.includes("वाढदिवस") ||
    q.includes("ऑर्डर मोठ्या")
  ) {
    return mr
      ? `होय! आम्ही **वाढदिवस, सण व पार्टीसाठी मोठ्या ऑर्डर्स** आनंदाने स्वीकारतो! 🎉\nखास रेट्स आणि बुकिंगसाठी आजच संपर्क साधा:\n• कॉल / WhatsApp: ${KITCHEN_PHONE}\n• ईमेल: ${KITCHEN_EMAIL}`
      : `Yes! We accept **birthday, festival & party bulk orders**! 🎉\nFor custom menus, bulk pricing, and advance booking:\n• Call / WhatsApp: ${KITCHEN_PHONE}\n• Email: ${KITCHEN_EMAIL}`;
  }

  // 6. Address / Location / Contact
  if (
    q.includes("address") ||
    q.includes("location") ||
    q.includes("where") ||
    q.includes("contact") ||
    q.includes("phone") ||
    q.includes("call") ||
    q.includes("whatsapp") ||
    q.includes("email") ||
    q.includes("पत्ता") ||
    q.includes("कुठे") ||
    q.includes("संपर्क")
  ) {
    return mr
      ? `श्री फूड संपर्क माहिती:\n• पत्ता: ${KITCHEN_ADDRESS}\n• कॉल / WhatsApp: ${KITCHEN_PHONE}\n• ईमेल: ${KITCHEN_EMAIL}\n• वेळ: ${KITCHEN_HOURS}`
      : `Shree Food Contact Details:\n• Address: ${KITCHEN_ADDRESS}\n• Call / WhatsApp: ${KITCHEN_PHONE}\n• Email: ${KITCHEN_EMAIL}\n• Hours: ${KITCHEN_HOURS}`;
  }

  // 7. Greeting
  if (
    ["hi", "hello", "hey", "namaskar", "namaste", "नमस्कार", "हॅलो"].some(
      (w) => q === w || q.startsWith(w + " ")
    )
  ) {
    return mr
      ? `नमस्कार! **श्री फूड** मध्ये तुमचे स्वागत आहे 🙏\nमी तुम्हाला मेनू, किंमती, किचन स्टेटस, ऑर्डर ट्रॅकिंग किंवा पेमेंटबद्दल मदत करू शकतो. काय विचारायचे आहे?`
      : `Namaste! Welcome to **Shree Food** 🙏\nI can help you with our menu & prices, live kitchen status, order tracking, UPI/COD payments, or party orders. How can I help you today?`;
  }

  // Default fallback
  return mr
    ? `मी तुम्हाला **मेनू व दर**, **किचन चालू/बंद स्थिती**, **ऑर्डर ट्रॅकिंग**, **पेमेंट (UPI/COD)** आणि **पार्टी ऑर्डर्स** बद्दल मदत करू शकतो.\nत्वरित मदतीसाठी खालील बटनांचा वापर करा किंवा कॉल करा: ${KITCHEN_PHONE}`
    : `I can help you with **Menu & Prices**, **Kitchen OPEN/CLOSED status**, **Order Tracking**, **UPI / COD Payments**, and **Party Orders**.\nFor anything else, tap Call or WhatsApp below (${KITCHEN_PHONE}).`;
}

async function tryGeminiReply(
  message: string,
  systemContext: string
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemContext }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: message }],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 300,
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof reply === "string" && reply.trim() ? reply.trim() : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const supabase = createClient();

    // 1. Live kitchen status
    let isOpen = true;
    try {
      const { data: statusRow } = await supabase
        .from("kitchen_settings")
        .select("is_open")
        .eq("id", 1)
        .single();
      if (statusRow && typeof statusRow.is_open === "boolean") {
        isOpen = statusRow.is_open;
      }
    } catch {
      // Default true
    }

    // 2. Live products catalog
    let products: ProductSummary[] = MOCK_PRODUCTS.map((p) => ({
      name: p.name,
      price: p.price,
      is_available: p.is_available,
    }));
    try {
      const { data: dbProducts } = await supabase
        .from("products")
        .select("name, price, is_available")
        .order("name", { ascending: true });
      if (dbProducts && dbProducts.length > 0) {
        products = dbProducts.map((p) => ({
          name: p.name,
          price: Number(p.price),
          is_available: Boolean(p.is_available),
        }));
      }
    } catch {
      // Fallback to mock catalog
    }

    // 3. Optional order lookup by Order ID or logged-in user
    let matchedOrder: OrderSummary | null = null;
    let latestUserOrders: OrderSummary[] = [];

    const ordMatch = message.match(/ord-[\w-]+/i);
    const uuidMatch = message.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
    );

    if (ordMatch) {
      const local = getOrderFromStore(ordMatch[0]);
      if (local) {
        matchedOrder = {
          id: local.id,
          order_status: local.order_status,
          payment_status: local.payment_status,
          total_amount: local.total_amount,
        };
      }
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!matchedOrder && uuidMatch && user) {
        const { data: dbOrd } = await supabase
          .from("orders")
          .select("id, order_status, payment_status, total_amount")
          .eq("id", uuidMatch[0])
          .single();
        if (dbOrd) {
          matchedOrder = {
            id: dbOrd.id,
            order_status: dbOrd.order_status,
            payment_status: dbOrd.payment_status,
            total_amount: Number(dbOrd.total_amount),
          };
        }
      }

      if (user) {
        const { data: userOrds } = await supabase
          .from("orders")
          .select("id, order_status, payment_status, total_amount")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(3);
        if (userOrds && userOrds.length > 0) {
          latestUserOrders = userOrds.map((o) => ({
            id: o.id,
            order_status: o.order_status,
            payment_status: o.payment_status,
            total_amount: Number(o.total_amount),
          }));
        }
      }
    } catch {
      // Ignore auth errors
    }

    if (latestUserOrders.length === 0) {
      const localAll = getOrdersFromStore();
      if (localAll.length > 0) {
        latestUserOrders = localAll.slice(0, 1).map((o) => ({
          id: o.id,
          order_status: o.order_status,
          payment_status: o.payment_status,
          total_amount: o.total_amount,
        }));
      }
    }

    // 4. Try Gemini AI if GEMINI_API_KEY is configured, else smart FAQ fallback
    const menuSummary = products
      .map(
        (p) =>
          `${p.name}: Rs ${p.price} (${p.is_available ? "Available" : "Sold out"})`
      )
      .join("; ");

    const orderContext = matchedOrder
      ? `Matched order #${matchedOrder.id}: status=${matchedOrder.order_status}, payment=${matchedOrder.payment_status}, total=Rs ${matchedOrder.total_amount}.`
      : latestUserOrders.length > 0
      ? `Latest order #${latestUserOrders[0].id}: status=${latestUserOrders[0].order_status}, payment=${latestUserOrders[0].payment_status}, total=Rs ${latestUserOrders[0].total_amount}.`
      : "No order found for this user yet.";

    const systemContext = [
      "You are the friendly AI Chat & Helpline Bot for Shree Food (श्री फूड), a 100% pure vegetarian homemade cloud kitchen in Shivane, Pune - 411023.",
      "Reply concisely (under 120 words) in the SAME language the customer uses (English or Marathi).",
      `Live kitchen status: ${isOpen ? "OPEN & taking orders" : "CLOSED right now"}. Regular hours: ${KITCHEN_HOURS}.`,
      `Menu: ${menuSummary}.`,
      `Payments: PhonePe UPI QR (${UPI_ID}) and Cash on Delivery (COD).`,
      `Helpline: Call/WhatsApp ${KITCHEN_PHONE}, Email ${KITCHEN_EMAIL}. We accept birthday & party bulk orders.`,
      orderContext,
    ].join("\n");

    const aiReply = await tryGeminiReply(message, systemContext);
    const reply =
      aiReply ||
      buildFaqReply(message, products, isOpen, matchedOrder, latestUserOrders);

    return NextResponse.json({
      success: true,
      reply,
      source: aiReply ? "ai" : "faq",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to process message";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
