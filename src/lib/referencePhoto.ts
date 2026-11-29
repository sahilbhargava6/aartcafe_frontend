import { shrinkImage } from "./shrinkImage";

// A customer's own reference photo (chosen when adding to the bag, or at checkout). It is made
// smaller in the browser, uploaded, and the link that comes back goes with the order and in the
// WhatsApp message, so the shop receives the photo.
const UPLOAD_URL = "https://aartcafe-backend-production-rjudvs.laravel.cloud/api/order-images";

export async function uploadReferencePhoto(file: File): Promise<string> {
  const body = new FormData();
  body.append("image", await shrinkImage(file, 2000), "reference.jpg");
  let res: Response;
  try {
    res = await fetch(UPLOAD_URL, { method: "POST", headers: { Accept: "application/json" }, body });
  } catch {
    throw new Error("Your photo could not be uploaded. Please check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (res.ok && typeof data?.url === "string") return data.url;
  if (res.status === 429) throw new Error("Too many photos in a short time. Please wait a few minutes and try again.");
  throw new Error(data?.errors?.image?.[0] || "Your photo could not be uploaded. Please try a different photo.");
}
