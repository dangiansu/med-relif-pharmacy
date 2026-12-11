import type { EnquiryCreateInput, SavingsCallbackInput } from "@mrp/shared";
import { tx } from "../db.js";
import { hmac } from "../lib/crypto.js";
import { badRequest } from "../lib/errors.js";
import * as enquiries from "../repositories/enquiry.repository.js";
import * as products from "../repositories/product.repository.js";
import { storePrescriptions } from "./prescription.service.js";

export async function createSavingsCallback(input: SavingsCallbackInput, ipHash: string, files: File[] = []) {
  const fingerprint = hmac(`${input.mobile}:savings`, "enq");
  const dup = await enquiries.recentDuplicate(fingerprint);
  if (dup) return { reference: dup.reference, duplicate: true };
  const reference = makeReference();
  const prescriptionKeys = await storePrescriptions(files);
  await enquiries.insertSavings({
    reference, customerName: input.customerName, mobile: input.mobile, message: input.details || null, prescriptionKeys,
    monthlySpendPaise: input.monthlySpend != null ? input.monthlySpend * 100 : null,
    utmSource: input.utmSource, utmMedium: input.utmMedium, utmCampaign: input.utmCampaign,
    landingPage: input.landingPage, referrer: input.referrer, ipHash, fingerprint,
  });
  return { reference, duplicate: false };
}

function makeReference() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `MRP-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function createEnquiry(input: EnquiryCreateInput, ipHash: string) {
  // Merge duplicate lines.
  const qty = new Map<number, number>();
  for (const it of input.items) qty.set(it.productId, Math.min(20, (qty.get(it.productId) ?? 0) + it.quantity));

  const fingerprint = hmac(`${input.mobile}:${[...qty].sort((a, b) => a[0] - b[0]).map((x) => x.join("x")).join(",")}`, "enq");
  const dup = await enquiries.recentDuplicate(fingerprint);
  if (dup) return { reference: dup.reference, duplicate: true };

  return tx(async (db) => {
    // Prices, names and availability come from the DB — never from the client.
    const rows = await products.findEnquirable([...qty.keys()], db);
    if (rows.length !== qty.size) throw badRequest("Some products are no longer available. Please review your list.");
    const items = rows.map((r) => ({
      productId: r.id,
      name: r.name,
      sku: r.sku,
      unitPricePaise: r.selling_price_paise ?? r.mrp_paise,
      quantity: qty.get(r.id)!,
    }));
    const reference = makeReference();
    await enquiries.insert(db, {
      reference, customerName: input.customerName, mobile: input.mobile, message: input.message || null,
      utmSource: input.utmSource, utmMedium: input.utmMedium, utmCampaign: input.utmCampaign,
      landingPage: input.landingPage, referrer: input.referrer, ipHash, fingerprint,
    }, items);
    return { reference, duplicate: false };
  });
}
