export type CatalogItem = { item: string; display_name: string; best_before: string | null; use_by: string | null };
export type CatalogService = { service: string; items: CatalogItem[] };
export type Shelf = { shelf: string; services: CatalogService[] };

export type LabelState = "fresh" | "use_soon" | "past_best_before" | "past_use_by";

export type FridgeLabel = {
  shelf: string;
  service: string;
  item: string;
  display_name: string;
  best_before: string | null;
  best_before_event: string | null;
  use_by: string | null;
  use_by_event: string | null;
  state: LabelState;
  days_to_best_before: number | null;
  days_to_use_by: number | null;
  consequence: string;
  replacement: string | null;
  fix_cli: string | null;
  fix_cfn: string | null;
  monthly_cost_usd: number | string | null;
  cost_assumptions: string | null;
  source_url: string;
  checked: string;
};

export type FridgeResult = {
  as_of: string;
  items: number;
  past_their_best: number;
  monthly_cost_usd: number | string;
  labels: FridgeLabel[];
};

export type Stats = {
  facts: number;
  services: number;
  fridges_checked: number;
  fridges_checked_today: number;
};

export type Picked = { service: string; item: string; display_name: string };
