"use client";

import React, { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { MOCK_PRODUCTS } from "@/lib/mock-data";
import { Product } from "@/types";
import { formatCurrency } from "@/lib/utils";
import {
  Sparkles,
  Image as ImageIcon,
  Video,
  Download,
  Copy,
  Check,
  Wand2,
  AlertCircle,
  Loader2,
  Layers,
  Phone,
} from "lucide-react";

type PlatformPreset = "Instagram Post 4:5" | "WhatsApp Status 9:16";

interface CampaignPlan {
  headline: string;
  subheadline: string;
  caption: string;
  imagePrompt: string;
  videoPrompt: string;
}

export default function AIMarketingStudio() {
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    MOCK_PRODUCTS[0]?.id || "custom"
  );
  const [customDishName, setCustomDishName] = useState("");
  const [offerText, setOfferText] = useState("Flat 20% OFF This Weekend");
  const [targetPlatform, setTargetPlatform] = useState<PlatformPreset>(
    "Instagram Post 4:5"
  );
  const [tone, setTone] = useState(
    "Warm festive lighting, authentic Maharashtrian homemade feel"
  );

  // Generated & editable campaign fields
  const [headline, setHeadline] = useState("");
  const [subheadline, setSubheadline] = useState("");
  const [caption, setCaption] = useState("");
  const [imagePrompt, setImagePrompt] = useState("");
  const [videoPrompt, setVideoPrompt] = useState("");

  const [isPlanning, setIsPlanning] = useState(false);
  const [planError, setPlanError] = useState("");
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedVideoPrompt, setCopiedVideoPrompt] = useState(false);

  // Flyer state
  const [flyerDataUrl, setFlyerDataUrl] = useState<string | null>(null);
  const [isGeneratingFlyer, setIsGeneratingFlyer] = useState(false);
  const [flyerError, setFlyerError] = useState("");
  const [showBrandOverlay, setShowBrandOverlay] = useState(true);
  const [isDownloadingFlyer, setIsDownloadingFlyer] = useState(false);
  const flyerPreviewRef = useRef<HTMLDivElement | null>(null);

  // Video state
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoStatusLabel, setVideoStatusLabel] = useState("");
  const [videoError, setVideoError] = useState("");
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const activeDishName =
    selectedProductId === "custom"
      ? customDishName.trim()
      : selectedProduct?.name || "";
  const aspectRatio: "4:5" | "9:16" = targetPlatform.includes("9:16")
    ? "9:16"
    : "4:5";

  useEffect(() => {
    async function loadProducts() {
      try {
        const res = await fetch("/api/products");
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setProducts(json.data);
          setSelectedProductId(json.data[0].id);
        }
      } catch {
        // Fallback to MOCK_PRODUCTS
      }
    }
    loadProducts();

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  // Revoke previous video object URL when replaced or unmounted
  useEffect(() => {
    return () => {
      if (videoBlobUrl) URL.revokeObjectURL(videoBlobUrl);
    };
  }, [videoBlobUrl]);

  const handleGenerateCampaign = async () => {
    if (!activeDishName) {
      setPlanError("Please select a dish or enter a custom dish name.");
      return;
    }

    setIsPlanning(true);
    setPlanError("");

    try {
      const res = await fetch("/api/marketing/campaign-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dishName: activeDishName,
          offerText,
          targetPlatform,
          tone,
          existingDishImageUrl:
            selectedProductId !== "custom"
              ? selectedProduct?.image_url
              : undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error || "Failed to generate campaign plan.");
      }

      const plan: CampaignPlan = json.data;
      setHeadline(plan.headline || "");
      setSubheadline(plan.subheadline || "");
      setCaption(plan.caption || "");
      setImagePrompt(plan.imagePrompt || "");
      setVideoPrompt(plan.videoPrompt || "");
    } catch (err: unknown) {
      setPlanError(
        err instanceof Error ? err.message : "Failed to generate campaign plan."
      );
    } finally {
      setIsPlanning(false);
    }
  };

  const handleCopyCaption = async () => {
    if (!caption) return;
    await navigator.clipboard?.writeText(caption);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  const handleCopyVideoPrompt = async () => {
    if (!videoPrompt) return;
    await navigator.clipboard?.writeText(videoPrompt);
    setCopiedVideoPrompt(true);
    setTimeout(() => setCopiedVideoPrompt(false), 2000);
  };

  const handleGenerateFlyer = async () => {
    if (!imagePrompt.trim()) {
      setFlyerError(
        "Generate a campaign plan first or enter an image prompt below."
      );
      return;
    }

    setIsGeneratingFlyer(true);
    setFlyerError("");

    try {
      const res = await fetch("/api/marketing/generate-flyer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imagePrompt: imagePrompt.trim(),
          aspectRatio,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success || !json.dataUrl) {
        throw new Error(json.error || "Failed to generate flyer image.");
      }

      setFlyerDataUrl(json.dataUrl);
    } catch (err: unknown) {
      setFlyerError(
        err instanceof Error ? err.message : "Failed to generate flyer image."
      );
    } finally {
      setIsGeneratingFlyer(false);
    }
  };

  const handleDownloadFlyer = async () => {
    if (!flyerDataUrl) return;
    setIsDownloadingFlyer(true);
    const filename = `shree-food-flyer-${Date.now()}.png`;

    try {
      let downloadHref = flyerDataUrl;

      if (showBrandOverlay && flyerPreviewRef.current) {
        downloadHref = await toPng(flyerPreviewRef.current, {
          cacheBust: true,
          pixelRatio: 2,
        });
      }

      const link = document.createElement("a");
      link.href = downloadHref;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: unknown) {
      setFlyerError(
        err instanceof Error ? err.message : "Failed to export flyer PNG."
      );
    } finally {
      setIsDownloadingFlyer(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim()) {
      setVideoError(
        "Generate a campaign plan first or enter a video prompt below."
      );
      return;
    }

    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    setIsGeneratingVideo(true);
    setVideoError("");
    setVideoStatusLabel("Directing scene...");

    try {
      const startRes = await fetch("/api/marketing/generate-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoPrompt: videoPrompt.trim(),
          aspectRatio: "9:16",
        }),
      });

      const startJson = await startRes.json();
      if (!startRes.ok || !startJson.success || !startJson.operationName) {
        throw new Error(
          startJson.error || "Could not start promo video generation."
        );
      }

      const operationName: string = startJson.operationName;
      let attempts = 0;
      const maxAttempts = 36; // ~3 minutes at 5s intervals

      setVideoStatusLabel("Rendering video...");

      const pollOnce = async () => {
        attempts += 1;
        try {
          const pollRes = await fetch(
            `/api/marketing/video-status?operationName=${encodeURIComponent(
              operationName
            )}`,
            { cache: "no-store" }
          );

          const contentType = pollRes.headers.get("content-type") || "";

          if (pollRes.ok && contentType.includes("video/mp4")) {
            const blob = await pollRes.blob();
            const objectUrl = URL.createObjectURL(blob);
            setVideoBlobUrl(objectUrl);
            setIsGeneratingVideo(false);
            setVideoStatusLabel("");
            if (pollTimerRef.current) {
              clearInterval(pollTimerRef.current);
              pollTimerRef.current = null;
            }
            return;
          }

          const pollJson = await pollRes.json();
          if (!pollRes.ok || pollJson.error) {
            throw new Error(pollJson.error || "Video rendering failed.");
          }

          setVideoStatusLabel(
            attempts < 4
              ? "Directing scene..."
              : `Rendering video... (${attempts * 5}s)`
          );

          if (attempts >= maxAttempts) {
            throw new Error(
              "Video rendering timed out. Please try again in a moment."
            );
          }
        } catch (pollErr: unknown) {
          if (pollTimerRef.current) {
            clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          setVideoError(
            pollErr instanceof Error
              ? pollErr.message
              : "Video polling failed."
          );
          setIsGeneratingVideo(false);
          setVideoStatusLabel("");
        }
      };

      pollTimerRef.current = setInterval(pollOnce, 5000);
      await pollOnce();
    } catch (err: unknown) {
      setVideoError(
        err instanceof Error ? err.message : "Failed to start promo video."
      );
      setIsGeneratingVideo(false);
      setVideoStatusLabel("");
    }
  };

  const handleDownloadVideo = () => {
    if (!videoBlobUrl) return;
    const link = document.createElement("a");
    link.href = videoBlobUrl;
    link.download = `shree-food-promo-${Date.now()}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-2xl bg-primary/15 text-primary">
              <Sparkles className="w-5 h-5" />
            </span>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-navy">
              AI Marketing Studio
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Generate branded flyers (PNG), captions, and 6-second promo videos (MP4) powered by Gemini AI
          </p>
        </div>

        <span className="px-3 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-800 text-[11px] font-bold">
          Render Free-Tier Safe • Zero Disk Storage
        </span>
      </div>

      {/* 1. AGENT PROMPT & CAMPAIGN BUILDER */}
      <section className="bg-white rounded-3xl border border-orange-100 p-5 sm:p-7 shadow-sm space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Wand2 className="w-4 h-4 text-primary" />
          <h2 className="font-display font-bold text-lg text-navy">
            1. Agent Prompt &amp; Campaign Builder
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {/* Dish Selector */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Select Dish
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-navy text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatCurrency(p.price)}
                </option>
              ))}
              <option value="custom">+ Custom Dish Name</option>
            </select>
          </div>

          {selectedProductId === "custom" && (
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Custom Dish Name
              </label>
              <input
                type="text"
                value={customDishName}
                onChange={(e) => setCustomDishName(e.target.value)}
                placeholder="e.g. Festive Modak Thali"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          )}

          {/* Offer Field */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Offer / Discount Text
            </label>
            <input
              type="text"
              value={offerText}
              onChange={(e) => setOfferText(e.target.value)}
              placeholder="e.g. Flat 20% OFF This Weekend"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Platform Preset */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Platform Preset
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                ["Instagram Post 4:5", "WhatsApp Status 9:16"] as PlatformPreset[]
              ).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTargetPlatform(preset)}
                  className={`py-2.5 px-2 rounded-xl border text-[11px] font-bold transition-all ${
                    targetPlatform === preset
                      ? "bg-primary text-white border-primary shadow-sm"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Conversational Instruction */}
        <div className="text-xs">
          <label className="block font-bold text-slate-700 mb-1.5">
            Creative Instruction for AI Agent
          </label>
          <textarea
            rows={2}
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            placeholder="e.g. Make it festive with warm golden lighting, brass thali, and family weekend vibes..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        {planError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2 overflow-hidden">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="break-words min-w-0">{planError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleGenerateCampaign}
            disabled={isPlanning}
            id="generate-campaign-btn"
            className="px-6 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-orange-500/20 flex items-center gap-2 transition-all disabled:opacity-60"
          >
            {isPlanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Planning Campaign...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Campaign</span>
              </>
            )}
          </button>
          <span className="text-[11px] text-slate-400">
            Creates editable headline, caption, image prompt &amp; video prompt before rendering media.
          </span>
        </div>

        {/* Editable Campaign Output */}
        {(headline || caption || imagePrompt || videoPrompt) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs">
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Flyer Headline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Flyer Subheadline
                </label>
                <input
                  type="text"
                  value={subheadline}
                  onChange={(e) => setSubheadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">
                    WhatsApp / Instagram Caption
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                  >
                    {copiedCaption ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Caption</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Image Prompt (editable)
                </label>
                <textarea
                  rows={4}
                  value={imagePrompt}
                  onChange={(e) => setImagePrompt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">
                    Video Prompt (editable)
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyVideoPrompt}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                  >
                    {copiedVideoPrompt ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Prompt</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={videoPrompt}
                  onChange={(e) => setVideoPrompt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2 & 3. FLYER STUDIO + VIDEO STUDIO */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 2. FLYER STUDIO */}
        <section className="bg-white rounded-3xl border border-orange-100 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-primary" />
              <h2 className="font-display font-bold text-lg text-navy">
                2. Flyer Studio (PNG)
              </h2>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showBrandOverlay}
                onChange={(e) => setShowBrandOverlay(e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-primary"
              />
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span>Brand Overlay Mode</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleGenerateFlyer}
              disabled={isGeneratingFlyer}
              id="generate-flyer-btn"
              className="w-full py-3 px-3 rounded-2xl bg-navy hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {isGeneratingFlyer ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Generating {aspectRatio}...</span>
                </>
              ) : (
                <>
                  <ImageIcon className="w-4 h-4 text-primary" />
                  <span>Generate AI Flyer ({aspectRatio})</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (selectedProduct?.image_url) {
                  setFlyerDataUrl(selectedProduct.image_url);
                  setShowBrandOverlay(true);
                  setFlyerError("");
                } else {
                  setFlyerError("Select a menu dish above to use its photo.");
                }
              }}
              disabled={isGeneratingFlyer || !selectedProduct?.image_url}
              className="w-full py-3 px-3 rounded-2xl bg-orange-50 hover:bg-orange-100 text-navy border border-orange-200 font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Layers className="w-4 h-4 text-primary" />
              <span>Use Dish Photo (Free)</span>
            </button>
          </div>

          {flyerError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2 overflow-hidden">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="break-words min-w-0">{flyerError}</span>
            </div>
          )}

          {/* Live Flyer Preview */}
          <div className="flex justify-center bg-cream/60 rounded-2xl border border-orange-100 p-4">
            {isGeneratingFlyer ? (
              <div
                className={`w-full max-w-xs ${
                  aspectRatio === "9:16" ? "aspect-[9/16]" : "aspect-[4/5]"
                } rounded-2xl bg-slate-200 animate-pulse flex items-center justify-center text-slate-500 text-xs font-semibold`}
              >
                Creating delicious visual...
              </div>
            ) : flyerDataUrl ? (
              <div
                ref={flyerPreviewRef}
                className={`relative w-full max-w-xs ${
                  aspectRatio === "9:16" ? "aspect-[9/16]" : "aspect-[4/5]"
                } rounded-2xl overflow-hidden shadow-xl bg-navy`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={flyerDataUrl}
                  alt="Generated Shree Food Flyer"
                  className="w-full h-full object-cover"
                />

                {showBrandOverlay && (
                  <div className="absolute inset-0 flex flex-col justify-between p-4 bg-gradient-to-b from-black/65 via-transparent to-black/80 text-white">
                    {/* Top Brand Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 bg-white/95 text-navy px-2.5 py-1.5 rounded-xl shadow-md">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/logo.png"
                          alt="Shree Food"
                          className="w-7 h-7 object-contain rounded-lg"
                        />
                        <div className="leading-tight">
                          <span className="font-display font-extrabold text-xs block">
                            श्री <span className="text-primary">फूड</span>
                          </span>
                          <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block">
                            Pure Veg Homemade
                          </span>
                        </div>
                      </div>

                      {selectedProduct && selectedProductId !== "custom" && (
                        <div className="bg-[#C81E1E] text-white px-3 py-1 rounded-full font-display font-extrabold text-sm shadow-lg">
                          {formatCurrency(selectedProduct.price)}
                        </div>
                      )}
                    </div>

                    {/* Bottom Offer & CTA */}
                    <div className="space-y-1.5 text-center">
                      {offerText && (
                        <span className="inline-block px-3 py-0.5 rounded-full bg-amber-400 text-navy text-[10px] font-extrabold uppercase tracking-wider shadow">
                          {offerText}
                        </span>
                      )}
                      <h3 className="font-display font-extrabold text-xl leading-tight drop-shadow">
                        {headline || activeDishName}
                      </h3>
                      {subheadline && (
                        <p className="text-[11px] text-orange-100 leading-snug drop-shadow">
                          {subheadline}
                        </p>
                      )}
                      <div className="mt-2 pt-2 border-t border-white/25 flex items-center justify-center gap-2 text-[11px] font-bold">
                        <Phone className="w-3 h-3 text-amber-300" />
                        <span>Order Now: 9284366544 • Shivane, Pune</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div
                className={`w-full max-w-xs ${
                  aspectRatio === "9:16" ? "aspect-[9/16]" : "aspect-[4/5]"
                } rounded-2xl border-2 border-dashed border-orange-200 flex flex-col items-center justify-center text-center p-6 text-slate-400 gap-2`}
              >
                <ImageIcon className="w-8 h-8 text-orange-300" />
                <p className="text-xs font-semibold">
                  Your AI flyer preview will appear here
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadFlyer}
              disabled={!flyerDataUrl || isDownloadingFlyer}
              className="py-2.5 px-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isDownloadingFlyer ? "Exporting..." : "Download Flyer (PNG)"}
              </span>
            </button>
            <button
              type="button"
              onClick={handleCopyCaption}
              disabled={!caption}
              className="py-2.5 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-navy border border-orange-200 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              {copiedCaption ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-primary" />
                  <span>Copy Caption</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* 3. PROMO VIDEO STUDIO */}
        <section className="bg-white rounded-3xl border border-orange-100 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Video className="w-4 h-4 text-primary" />
              <h2 className="font-display font-bold text-lg text-navy">
                3. Promo Video Studio (MP4)
              </h2>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              Veo 3.1 • 9:16
            </span>
          </div>

          <button
            type="button"
            onClick={handleGenerateVideo}
            disabled={isGeneratingVideo}
            id="generate-video-btn"
            className="w-full py-3 rounded-2xl bg-navy hover:bg-slate-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {isGeneratingVideo ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span>{videoStatusLabel || "Rendering video..."}</span>
              </>
            ) : (
              <>
                <Video className="w-4 h-4 text-primary" />
                <span>Generate Promo Video (6s)</span>
              </>
            )}
          </button>

          {videoError && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-start gap-2 overflow-hidden">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span className="break-words min-w-0">{videoError}</span>
            </div>
          )}

          {/* Live Video Preview */}
          <div className="flex justify-center bg-cream/60 rounded-2xl border border-orange-100 p-4 flex-1">
            {isGeneratingVideo ? (
              <div className="w-full max-w-xs aspect-[9/16] rounded-2xl bg-navy/90 text-white flex flex-col items-center justify-center gap-3 p-6 text-center">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
                <p className="font-display font-bold text-sm">
                  {videoStatusLabel || "Rendering video..."}
                </p>
                <p className="text-[11px] text-slate-300">
                  Polling every 5 seconds. Veo videos usually take 30–90 seconds.
                </p>
              </div>
            ) : videoBlobUrl ? (
              <video
                src={videoBlobUrl}
                controls
                loop
                playsInline
                className="w-full max-w-xs aspect-[9/16] rounded-2xl shadow-xl bg-black object-cover"
              />
            ) : (
              <div className="w-full max-w-xs aspect-[9/16] rounded-2xl border-2 border-dashed border-orange-200 flex flex-col items-center justify-center text-center p-6 text-slate-400 gap-2">
                <Video className="w-8 h-8 text-orange-300" />
                <p className="text-xs font-semibold">
                  Your 6-second promo video preview will appear here
                </p>
                <p className="text-[11px]">
                  Tip: Generates vertical 9:16 video ideal for WhatsApp Status &amp; Instagram Reels.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleDownloadVideo}
            disabled={!videoBlobUrl}
            className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Video (MP4)</span>
          </button>
        </section>
      </div>
    </div>
  );
}
