"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function KitchenStatusBadge() {
  const [isOpen, setIsOpen] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    async function fetchStatus() {
      try {
        const res = await fetch("/api/kitchen-status", { cache: "no-store" });
        const json = await res.json();
        if (active && json.success && typeof json.is_open === "boolean") {
          setIsOpen(json.is_open);
        }
      } catch {
        // Keep current status on transient failure
      }
    }

    fetchStatus();

    const supabase = createClient();
    const channel = supabase
      .channel("public_kitchen_status_channel")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "kitchen_settings",
        },
        (payload) => {
          const next = (payload.new as { is_open?: boolean })?.is_open;
          if (typeof next === "boolean") {
            setIsOpen(next);
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/50">
      {isOpen ? (
        <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          Kitchen is OPEN &amp; taking orders!
        </p>
      ) : (
        <p className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          Kitchen is CLOSED right now
        </p>
      )}
      <p className="text-[11px] text-slate-400 mt-1">
        वाढदिवस व पार्टी ऑर्डर्स स्विकारल्या जातात
      </p>
    </div>
  );
}
