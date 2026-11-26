import CatalogDetail from "@/components/settings/CatalogDetail";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Catalog Items",
  description: "Manage quotation catalog items",
};

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return (
    <div className="vendor-form">
      <CatalogDetail catalogId={id} />
    </div>
  );
}
