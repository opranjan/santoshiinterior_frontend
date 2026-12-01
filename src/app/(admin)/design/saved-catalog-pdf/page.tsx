import SavedCatalogPdfsPage from "@/components/design/SavedCatalogPdfsPage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Saved Catalog PDF",
};

export default function SavedCatalogPdfRoute() {
  return <SavedCatalogPdfsPage />;
}
