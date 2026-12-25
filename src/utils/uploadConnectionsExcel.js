import { getItem } from "./localStore";
import { getRestApiBaseUrl } from "./apiConfig";

export async function uploadConnectionsExcel(file, { auctioneerUserId, bucketName }) {
  const form = new FormData();
  form.append("file", file);
  form.append("auctioneer_userId", auctioneerUserId);
  form.append("bucketName", bucketName);
  const token = getItem("auth_token");
  const res = await fetch(`${getRestApiBaseUrl()}/excel_upload`, {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Upload failed (${res.status})`);
  }
  return res.json();
}