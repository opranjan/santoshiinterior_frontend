import CatalogFormPage from "@/components/settings/CatalogFormPage";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Create Catalog",
  description: "Create a new quotation catalog",
};

export default function Page() {
  return (
    <div className="vendor-form">
      <CatalogFormPage />
    </div>
  );
}
