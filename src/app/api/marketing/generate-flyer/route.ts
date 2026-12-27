import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { createGeminiClient } from "@/lib/gemini";

const flyerSchema = z.object({
  imagePrompt: z.string().min(5, "Image prompt is required").max(2000),
  aspectRatio: z.enum(["4:5", "9:16"]).optional().default("4:5"),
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
    const parsed = flyerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid flyer request", details: parsed.error.flatten() },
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

    const { imagePrompt, aspectRatio } = parsed.data;

    const enhancedPrompt = `${imagePrompt}\n\nStyle: Ultra-sharp commercial Indian food photography for Shree Food cloud kitchen, warm cream and saffron-orange lighting accents, clean negative space for brand header/footer overlay, appetizing composition, no watermarks, no garbled text.`;

    const candidateModels = [
      "gemini-2.5-flash-image",
      "gemini-3.1-flash-lite-image",
    ];

    let lastErrorMsg = "";
    let quotaExceeded = false;

    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: enhancedPrompt,
          config: {
            responseModalities: ["IMAGE"],
            imageConfig: {
              aspectRatio,
            },
          },
        });

        const parts = response.candidates?.[0]?.content?.parts || [];
        const imagePart = parts.find(
          (part) =>
            part.inlineData?.data &&
            (part.inlineData.mimeType?.startsWith("image/") ?? true)
        );

        if (imagePart?.inlineData?.data) {
          const mimeType = imagePart.inlineData.mimeType || "image/png";
          const imageBase64 = imagePart.inlineData.data;

          return NextResponse.json({
            success: true,
            model,
            mimeType,
            imageBase64,
            dataUrl: `data:${mimeType};base64,${imageBase64}`,
          });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        lastErrorMsg = msg;
        if (/429|RESOURCE_EXHAUSTED|quota|limit:\s*0/i.test(msg)) {
          quotaExceeded = true;
        }
      }
    }

    if (quotaExceeded) {
      return NextResponse.json(
        {
          error:
            "Gemini image generation quota is 0 on your current Free Tier API key (Google AI Studio requires billing for AI image models). Click 'Use Dish Photo' below to create & download a crisp branded PNG flyer right now using your real dish photo + AI headline & caption!",
          code: "IMAGE_QUOTA_EXCEEDED",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        error:
          lastErrorMsg ||
          "No image was returned by Gemini. Try adjusting your prompt or use your real dish photo below.",
      },
      { status: 502 }
    );
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to generate flyer image";
    console.error("POST /api/marketing/generate-flyer error:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
