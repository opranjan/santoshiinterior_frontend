import type { FlowBlock } from "@/components/quotations/MakerLayoutCanvas";
import { defaultPreparedHtml } from "@/components/quotations/MakerRichTextEditor";
import {
  isPersistedImageUrl,
  resolveQuotationImageUrl,
} from "@/lib/quotationMakerLayout";

export type PreparedForContext = {
  clientName?: string;
  projectTitle?: string;
  phone?: string;
  reference?: string;
};

export function extractReferenceFromNotes(notes?: string | null, fallback = "—") {
  if (!notes?.trim()) return fallback;
  const ref = notes
    .replace(/^Ref:\s*/i, "")
    .split("|")[0]
    .trim();
  return ref || fallback;
}

export function buildPreparedForContext(
  raw: Record<string, unknown>,
  fallback?: PreparedForContext
): PreparedForContext {
  const lead = raw.lead as Record<string, unknown> | null | undefined;
  const customer = raw.customer as Record<string, unknown> | null | undefined;

  const clientName =
    String(raw.clientName || lead?.clientName || customer?.name || "").trim() ||
    fallback?.clientName ||
    "";

  const projectTitle =
    String(lead?.projectName || raw.title || fallback?.projectTitle || "").trim() ||
    "INTERIOR WORK";

  const phone =
    String(raw.phone || lead?.phone || customer?.phone || fallback?.phone || "").trim() ||
    "—";

  const reference =
    extractReferenceFromNotes(
      typeof raw.notes === "string" ? raw.notes : null,
      fallback?.reference || "—"
    );

  return { clientName, projectTitle, phone, reference };
}

export function isPlaceholderPreparedHtml(html: string): boolean {
  const normalized = html.replace(/\s+/g, " ").trim().toLowerCase();
  if (!normalized) return true;
  if (normalized.includes("client name")) return true;
  if (/<strong>client<\/strong>/.test(normalized) && normalized.includes("interior work")) {
    return true;
  }
  if (normalized.includes("prepared for") && /<strong>client<\/strong>/.test(normalized)) {
    return true;
  }
  return false;
}

export function applyClientToLayoutBlocks(
  blocks: FlowBlock[],
  ctx: PreparedForContext,
  { force = false }: { force?: boolean } = {}
): FlowBlock[] {
  if (!ctx.clientName?.trim()) return blocks;

  const preparedHtml = defaultPreparedHtml({
    clientName: ctx.clientName,
    projectTitle: ctx.projectTitle,
    phone: ctx.phone,
    reference: ctx.reference,
  });

  return blocks.map((block) => {
    if (block.type === "detailsRow") {
      if (force || isPlaceholderPreparedHtml(block.preparedHtml)) {
        return { ...block, preparedHtml };
      }
      return block;
    }
    if (block.type === "preparedFor") {
      if (force || isPlaceholderPreparedHtml(block.html)) {
        return { ...block, html: preparedHtml };
      }
      return block;
    }
    return block;
  });
}

function extractTemplateCompanyHtml(templateBlocks: FlowBlock[]): string | null {
  const row = templateBlocks.find((b) => b.type === "detailsRow");
  if (row?.type === "detailsRow") return row.companyHtml;
  const company = templateBlocks.find((b) => b.type === "company");
  if (company?.type === "company") return company.html;
  return null;
}

function extractRichtextHtml(
  templateBlocks: FlowBlock[],
  titleNeedle: string
): string | null {
  const block = templateBlocks.find(
    (b) =>
      b.type === "richtext" &&
      b.title.toLowerCase().includes(titleNeedle.toLowerCase())
  );
  if (block?.type === "richtext") return block.html;
  return null;
}

/** Pull company, bank, and terms from a saved settings template into a quotation layout. */
export function mergeTemplateSettingsIntoLayout(
  blocks: FlowBlock[],
  templateBlocks: FlowBlock[],
  ctx: PreparedForContext
): FlowBlock[] {
  if (!templateBlocks.length) {
    return applyClientToLayoutBlocks(blocks, ctx);
  }

  const companyHtml = extractTemplateCompanyHtml(templateBlocks);
  const bankHtml = extractRichtextHtml(templateBlocks, "bank");
  const termsHtml = extractRichtextHtml(templateBlocks, "terms");
  const bankQr = (() => {
    const block = templateBlocks.find(
      (b) =>
        b.type === "richtext" &&
        b.title.toLowerCase().includes("bank") &&
        Boolean(b.qrImageUrl)
    );
    if (block?.type === "richtext" && isPersistedImageUrl(block.qrImageUrl)) {
      return resolveQuotationImageUrl(block.qrImageUrl);
    }
    return "";
  })();

  const merged = blocks.map((block) => {
    if (block.type === "detailsRow" && companyHtml) {
      return { ...block, companyHtml };
    }
    if (block.type === "company" && companyHtml) {
      return { ...block, html: companyHtml };
    }
    if (block.type === "richtext") {
      const title = block.title.toLowerCase();
      if (title.includes("bank") && (bankHtml || bankQr)) {
        return {
          ...block,
          ...(bankHtml ? { html: bankHtml } : {}),
          ...(bankQr ? { qrImageUrl: bankQr } : {}),
        };
      }
      if (title.includes("terms") && termsHtml) {
        return { ...block, html: termsHtml };
      }
    }
    return block;
  });

  return applyClientToLayoutBlocks(fillMissingImagesFromTemplate(merged, templateBlocks), ctx);
}

function fillMissingImagesFromTemplate(
  blocks: FlowBlock[],
  templateBlocks: FlowBlock[]
): FlowBlock[] {
  const extras = templateBlocks.filter(
    (block) =>
      (block.type === "banner" || block.type === "image") &&
      "imageUrl" in block &&
      isPersistedImageUrl(block.imageUrl)
  );
  const used = new Set<string>();

  const takeMatch = (block: FlowBlock) => {
    const sameId = extras.find((t) => t.id === block.id && !used.has(t.id));
    if (sameId) {
      used.add(sameId.id);
      return sameId;
    }
    const size = block.type === "image" ? block.size : "full";
    const match = extras.find((t) => {
      if (used.has(t.id)) return false;
      const tSize = t.type === "image" ? t.size : "full";
      return tSize === size;
    });
    if (match) used.add(match.id);
    return match;
  };

  return blocks.map((block) => {
    if (block.type !== "banner" && block.type !== "image") return block;
    if (isPersistedImageUrl(block.imageUrl)) {
      const resolved = {
        ...block,
        imageUrl: resolveQuotationImageUrl(block.imageUrl),
      };
      if (block.type === "banner" && block.logoUrl) {
        return {
          ...resolved,
          logoUrl: resolveQuotationImageUrl(block.logoUrl),
        };
      }
      return resolved;
    }
    const fromTemplate = takeMatch(block);
    if (fromTemplate && "imageUrl" in fromTemplate) {
      const merged = {
        ...block,
        imageUrl: resolveQuotationImageUrl(fromTemplate.imageUrl),
      };
      if (
        block.type === "banner" &&
        fromTemplate.type === "banner" &&
        fromTemplate.logoUrl
      ) {
        return {
          ...merged,
          logoUrl: resolveQuotationImageUrl(fromTemplate.logoUrl),
        };
      }
      return merged;
    }
    return block;
  });
}

export function buildLayoutFromTemplate(
  templateBlocks: FlowBlock[],
  ctx: PreparedForContext
): FlowBlock[] {
  if (!templateBlocks.length) return [];
  return applyClientToLayoutBlocks(
    templateBlocks.map((block) => {
      if (block.type === "banner") {
        return {
          ...block,
          imageUrl: resolveQuotationImageUrl(block.imageUrl),
          logoUrl: block.logoUrl
            ? resolveQuotationImageUrl(block.logoUrl)
            : block.logoUrl,
        };
      }
      if (block.type === "image") {
        return {
          ...block,
          imageUrl: resolveQuotationImageUrl(block.imageUrl),
        };
      }
      return { ...block };
    }),
    ctx
  );
}
