import { connection } from "next/server";
import { backendConfig, json, notConfigured, SHELF_ORDER, type Fact } from "../../../lib/backend";

export async function GET() {
  await connection();
  const cfg = backendConfig();
  if (!cfg) return notConfigured();
  try {
    const res = await fetch(
      `${cfg.url}/rest/facts?select=shelf,service,item,display_name,best_before,use_by&order=shelf,service,best_before`,
      {
        headers: { apikey: cfg.key, accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!res.ok) {
      console.error("catalog error", res.status, (await res.text()).slice(0, 500));
      return json({ error: "The shelves are being stocked. Please try again in a moment." }, 502);
    }
    const rows = (await res.json()) as Fact[];
    const shelves = new Map<string, Map<string, Fact[]>>();
    for (const r of Array.isArray(rows) ? rows : []) {
      if (!shelves.has(r.shelf)) shelves.set(r.shelf, new Map());
      const services = shelves.get(r.shelf)!;
      if (!services.has(r.service)) services.set(r.service, []);
      services.get(r.service)!.push(r);
    }
    const rank = (s: string) => {
      const i = SHELF_ORDER.indexOf(s);
      return i === -1 ? SHELF_ORDER.length : i;
    };
    const out = [...shelves.entries()]
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
      .map(([shelf, services]) => ({
        shelf,
        services: [...services.entries()].map(([service, items]) => ({
          service,
          items: items.map(({ item, display_name, best_before, use_by }) => ({
            item,
            display_name,
            best_before,
            use_by,
          })),
        })),
      }));
    return json(out);
  } catch (err) {
    console.error("catalog unreachable", err);
    return json({ error: "The shelves are being stocked. Please try again in a moment." }, 502);
  }
}
