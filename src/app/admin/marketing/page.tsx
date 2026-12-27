"use client";

import React from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AIMarketingStudio from "@/components/admin/AIMarketingStudio";

export default function AdminMarketingPage() {
  return (
    <div className="flex flex-col md:flex-row min-h-[calc(100vh-5rem)] bg-slate-50">
      <AdminSidebar />
      <main className="flex-1 p-4 sm:p-8 max-w-7xl">
        <AIMarketingStudio />
      </main>
    </div>
  );
}
