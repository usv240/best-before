import { connection } from "next/server";
import { callBackend, json } from "../../../lib/backend";

const MAX_ITEMS = 20;
const MAX_LEN = 120;

export async function POST(req: Request) {
  await connection();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Send your fridge as JSON: {\"items\":[{\"service\":\"...\",\"item\":\"...\"}]}." }, 400);
  }
  const items = (body as { items?: unknown })?.items;
  if (!Array.isArray(items) || items.length === 0) {
    return json({ error: "Add at least one item to your fridge first." }, 400);
  }
  if (items.length > MAX_ITEMS) {
    return json({ error: `Your fridge holds up to ${MAX_ITEMS} items at a time.` }, 400);
  }
  const clean: { service: string; item: string }[] = [];
  for (const it of items) {
    const service = (it as { service?: unknown })?.service;
    const item = (it as { item?: unknown })?.item;
    if (
      typeof service !== "string" ||
      typeof item !== "string" ||
      !service.trim() ||
      !item.trim() ||
      service.length > MAX_LEN ||
      item.length > MAX_LEN
    ) {
      return json({ error: "Each item needs a service and a version, both as short text." }, 400);
    }
    clean.push({ service: service.trim(), item: item.trim() });
  }
  return callBackend("/rest/rpc/check_fridge", { method: "POST", body: { items: clean } });
}
