import CatalogFormPage from "@/components/settings/CatalogFormPage";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Edit Catalog",
  description: "Edit quotation catalog",
};

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return (
    <div className="vendor-form">
      <CatalogFormPage catalogId={id} />
    </div>
  );
}
