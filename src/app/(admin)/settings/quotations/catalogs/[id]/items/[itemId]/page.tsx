import CatalogDetail from "@/components/settings/CatalogDetail";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Edit Catalog Item",
  description: "Edit a quotation catalog item",
};

type Props = { params: Promise<{ id: string; itemId: string }> };

export default async function Page({ params }: Props) {
  const { id, itemId } = await params;
  return (
    <div className="vendor-form">
      <CatalogDetail catalogId={id} itemFormId={itemId} />
    </div>
  );
}
