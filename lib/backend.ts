// Server-only helper: talks to the Amplify Gen 3 data API with the guest key in the `apikey` header only.

export type Fact = {
  shelf: string;
  service: string;
  item: string;
  display_name: string;
  best_before: string | null;
  use_by: string | null;
};

export const SHELF_ORDER = ["Lambda", "Databases", "Containers", "AI models", "Servers", "Platforms"];

export function backendConfig(): { url: string; key: string } | null {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function notConfigured(): Response {
  return json(
    {
      error:
        "The fridge is not connected yet. Set AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY to open it.",
    },
    503,
  );
}

export async function callBackend(path: string, init?: { method?: string; body?: unknown }): Promise<Response> {
  const cfg = backendConfig();
  if (!cfg) return notConfigured();
  try {
    const res = await fetch(`${cfg.url}${path}`, {
      method: init?.method ?? "GET",
      headers: { apikey: cfg.key, "content-type": "application/json", accept: "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error("backend error", path, res.status, text.slice(0, 500));
      return json({ error: "The fridge is taking a moment. Please try again." }, 502);
    }
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      return json({ error: "The fridge sent something unexpected. Please try again." }, 502);
    }
    return json(data);
  } catch (err) {
    console.error("backend unreachable", path, err);
    return json({ error: "The fridge is taking a moment. Please try again." }, 502);
  }
}
