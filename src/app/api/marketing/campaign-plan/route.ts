import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { createGeminiClient } from "@/lib/gemini";

const campaignPlanSchema = z.object({
  dishName: z.string().min(1, "Dish name is required").max(120),
  offerText: z.string().max(160).optional().default(""),
  targetPlatform: z
    .enum(["WhatsApp Status 9:16", "Instagram Post 4:5"])
    .optional()
    .default("Instagram Post 4:5"),
  tone: z.string().max(300).optional().default("Warm, appetizing, festive"),
  existingDishImageUrl: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const auth = await verifyAdminRequest();
    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = campaignPlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid campaign request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const ai = createGeminiClient();
    if (!ai) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured on the server. Add it to your environment variables (.env.local / Render).",
        },
        { status: 503 }
      );
    }

    const { dishName, offerText, targetPlatform, tone, existingDishImageUrl } =
      parsed.data;

    const aspectHint = targetPlatform.includes("9:16") ? "9:16 vertical" : "4:5 portrait";

    const prompt = [
      `You are a senior food marketing creative director for "Shree Food (श्री फूड)", a 100% pure vegetarian homemade cloud kitchen in Shivane, Pune (Phone/WhatsApp: 9284366544).`,
      `Brand palette: warm cream (#FFF7ED), vibrant saffron orange (#F97316), deep navy (#172033), rich crimson (#C81E1E).`,
      `Create a promotional campaign plan for:`,
      `- Dish: ${dishName}`,
      `- Offer / Highlight: ${offerText || "Freshly prepared homemade pure veg specialty"}`,
      `- Target Platform: ${targetPlatform} (${aspectHint})`,
      `- Creative Direction / Tone: ${tone}`,
      existingDishImageUrl
        ? `- Reference dish photo exists in our catalog (${existingDishImageUrl}). Keep styling authentic to Maharashtrian homemade presentation.`
        : "",
      `Important for imagePrompt: Describe ONLY clean high-end food photography and poster backdrop composition with rich lighting and space at the top/bottom for overlays. Avoid clutter or misspelled tiny text.`,
      `Important for videoPrompt: Describe a cinematic 6-second vertical food promo shot with smooth camera motion, rising steam, warm golden lighting, and mouthwatering textures.`,
    ]
      .filter(Boolean)
      .join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: "Punchy short offer headline for the flyer (max 8 words).",
            },
            subheadline: {
              type: Type.STRING,
              description: "Short appetizing tagline (max 14 words).",
            },
            caption: {
              type: Type.STRING,
              description:
                "Ready-to-post WhatsApp/Instagram caption with emojis, call-to-action with phone 9284366544, and hashtags.",
            },
            imagePrompt: {
              type: Type.STRING,
              description:
                "Detailed commercial food photography and flyer composition prompt.",
            },
            videoPrompt: {
              type: Type.STRING,
              description:
                "Cinematic 6-second food promo video prompt with camera motion and lighting.",
            },
          },
          required: [
            "headline",
            "subheadline",
            "caption",
            "imagePrompt",
            "videoPrompt",
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty campaign plan." },
        { status: 502 }
      );
    }

    const plan = JSON.parse(rawText);
    return NextResponse.json({ success: true, data: plan });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to generate campaign plan";
    console.error("POST /api/marketing/campaign-plan error:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
