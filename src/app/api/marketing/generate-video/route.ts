import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { createGeminiClient } from "@/lib/gemini";

const videoSchema = z.object({
  videoPrompt: z.string().min(5, "Video prompt is required").max(2000),
  aspectRatio: z.enum(["9:16", "16:9"]).optional().default("9:16"),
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
    const parsed = videoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid video request", details: parsed.error.flatten() },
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

    const { videoPrompt, aspectRatio } = parsed.data;

    try {
      const operation = await ai.models.generateVideos({
        model: "veo-3.1-fast-generate-001",
        prompt: `${videoPrompt}\nCinematic 6-second Indian pure vegetarian food commercial, warm golden lighting, rising steam, appetizing textures, smooth camera motion, no text or watermarks.`,
        config: {
          aspectRatio,
          numberOfVideos: 1,
        },
      });

      if (!operation?.name) {
        return NextResponse.json(
          { error: "Video generation started but returned no operation name." },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        operationName: operation.name,
        done: Boolean(operation.done),
      });
    } catch (veoErr: unknown) {
      const rawMsg =
        veoErr instanceof Error ? veoErr.message : String(veoErr);
      const isAccessIssue =
        /permission|quota|billing|not found|unsupported|access|403|404/i.test(
          rawMsg
        );

      return NextResponse.json(
        {
          error: isAccessIssue
            ? "Your GEMINI_API_KEY does not currently have access to Veo 3.1 video generation (billing/tier may be required). You can still generate campaigns and PNG flyers, or copy the video prompt into Google Flow / AI Studio."
            : rawMsg,
          code: isAccessIssue ? "VEO_ACCESS_UNAVAILABLE" : "VEO_ERROR",
        },
        { status: isAccessIssue ? 403 : 502 }
      );
    }
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to start video generation";
    console.error("POST /api/marketing/generate-video error:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
