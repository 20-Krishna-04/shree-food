import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { getGeminiApiKey } from "@/lib/gemini";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await verifyAdminRequest();
    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const operationName = searchParams.get("operationName")?.trim();

    if (!operationName) {
      return NextResponse.json(
        { error: "Missing operationName query parameter." },
        { status: 400 }
      );
    }

    // Allow only standard Gemini operation resource names
    if (!/^[a-zA-Z0-9/_-]+$/.test(operationName)) {
      return NextResponse.json(
        { error: "Invalid operationName format." },
        { status: 400 }
      );
    }

    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 503 }
      );
    }

    const statusUrl = `https://generativelanguage.googleapis.com/v1beta/${operationName}?key=${encodeURIComponent(
      apiKey
    )}`;

    const statusRes = await fetch(statusUrl, {
      method: "GET",
      cache: "no-store",
    });

    if (!statusRes.ok) {
      const errText = await statusRes.text();
      return NextResponse.json(
        {
          error: `Failed to poll video operation status (${statusRes.status}).`,
          details: errText.slice(0, 300),
        },
        { status: 502 }
      );
    }

    const opData = await statusRes.json();

    if (!opData.done) {
      return NextResponse.json({
        success: true,
        done: false,
        status: "rendering",
      });
    }

    if (opData.error) {
      return NextResponse.json(
        {
          done: true,
          error: opData.error.message || "Video generation failed.",
        },
        { status: 502 }
      );
    }

    // Extract video URI or inline bytes returned by Veo operation
    const generatedVideo =
      opData?.response?.generateVideoResponse?.generatedSamples?.[0]?.video ||
      opData?.response?.generatedVideos?.[0]?.video;

    const videoUri: string | undefined = generatedVideo?.uri;
    const inlineBytes: string | undefined = generatedVideo?.videoBytes;

    if (inlineBytes) {
      const buffer = Buffer.from(inlineBytes, "base64");
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": "video/mp4",
          "Content-Disposition": `inline; filename="shree-food-promo-${Date.now()}.mp4"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (!videoUri) {
      return NextResponse.json(
        {
          done: true,
          error: "Video operation completed, but no MP4 video stream was found.",
        },
        { status: 502 }
      );
    }

    // Stream MP4 directly into memory/response without writing to disk (Render free tier safe)
    const separator = videoUri.includes("?") ? "&" : "?";
    const downloadUrl = videoUri.includes("key=")
      ? videoUri
      : `${videoUri}${separator}key=${encodeURIComponent(apiKey)}`;

    const videoRes = await fetch(downloadUrl, {
      method: "GET",
      headers: { "x-goog-api-key": apiKey },
    });

    if (!videoRes.ok || !videoRes.body) {
      return NextResponse.json(
        { error: `Failed to fetch generated MP4 (${videoRes.status}).` },
        { status: 502 }
      );
    }

    return new NextResponse(videoRes.body, {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `inline; filename="shree-food-promo-${Date.now()}.mp4"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to check video status";
    console.error("GET /api/marketing/video-status error:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
