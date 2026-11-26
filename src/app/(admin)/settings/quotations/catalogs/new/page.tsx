import CatalogFormPage from "@/components/settings/CatalogFormPage";
import { Metadata } from "next";
import React, { Suspense } from "react";

export const metadata: Metadata = {
  title: "Create Catalog",
  description: "Create a new quotation catalog",
};

export default function Page() {
  return (
    <div className="vendor-form">
      <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading…</div>}>
        <CatalogFormPage />
      </Suspense>
    </div>
  );
}
