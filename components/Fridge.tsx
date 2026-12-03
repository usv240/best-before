"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FridgeResult, Picked, Shelf, Stats } from "../lib/types";
import { fmtUsd, plural, STATE_RANK, toNumber } from "../lib/format";
import Label from "./Label";
import StateIcon from "./StateIcon";
import s from "./fridge.module.css";

const MAX_ITEMS = 20;

type Flat = Picked & { shelf: string };

function findTypical(flat: Flat[]): Picked[] {
  const pick = (...preds: ((f: Flat) => boolean)[]) => {
    for (const p of preds) {
      const hit = flat.find(p);
      if (hit) return hit;
    }
    return undefined;
  };
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, "");
  const out = [
    pick(
      (f) => /lambda/i.test(f.service) && norm(f.item) === "python3.10",
      (f) => /lambda/i.test(f.service) && /python 3\.10/i.test(f.display_name),
    ),
    pick(
      (f) => /rds/i.test(f.service) && /postgres/i.test(f.service) && (f.item === "13" || /postgresql 13\b/i.test(f.display_name)),
      (f) => /postgres/i.test(f.service) && (f.item === "13" || /postgresql 13\b/i.test(f.display_name)),
      (f) => /postgresql 13\b/i.test(f.display_name),
    ),
    pick(
      (f) => /eks/i.test(f.service) && (f.item === "1.34" || /1\.34\b/.test(f.display_name)),
      (f) => /kubernetes 1\.34\b/i.test(f.display_name),
    ),
    pick(
      (f) => ["al2", "amazonlinux2", "amazon-linux-2"].includes(norm(f.item)),
      (f) => /amazon linux 2(?!\d)/i.test(f.display_name),
    ),
  ];
  return out.filter((x): x is Flat => Boolean(x)).map(({ service, item, display_name }) => ({ service, item, display_name }));
}

const key = (p: { service: string; item: string }) => `${p.service}::${p.item}`;

export default function Fridge() {
  const [catalog, setCatalog] = useState<Shelf[] | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [openService, setOpenService] = useState<string | null>(null);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [result, setResult] = useState<FridgeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cleaned, setCleaned] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const calmRef = useRef<HTMLDivElement>(null);

  const loadStats = useCallback(async () => {
    try {
      const r = await fetch("/api/stats", { cache: "no-store" });
      if (r.ok) setStats((await r.json()) as Stats);
    } catch {
      /* the footer keeps its plain line */
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    setCatalogError(null);
    try {
      const r = await fetch("/api/catalog", { cache: "no-store" });
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error ?? "The shelves are being stocked.");
      setCatalog(data as Shelf[]);
    } catch (e) {
      setCatalogError(e instanceof Error ? e.message : "The shelves are being stocked.");
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    loadStats();
  }, [loadCatalog, loadStats]);

  const flat = useMemo<Flat[]>(
    () =>
      (catalog ?? []).flatMap((sh) =>
        sh.services.flatMap((sv) =>
          sv.items.map((it) => ({ shelf: sh.shelf, service: sv.service, item: it.item, display_name: it.display_name })),
        ),
      ),
    [catalog],
  );
  const typical = useMemo(() => findTypical(flat), [flat]);
  const pickedKeys = useMemo(() => new Set(picked.map(key)), [picked]);

  function toggle(p: Picked) {
    setError(null);
    setPicked((cur) => {
      if (cur.some((c) => key(c) === key(p))) return cur.filter((c) => key(c) !== key(p));
      if (cur.length >= MAX_ITEMS) {
        setError(`Your fridge holds up to ${MAX_ITEMS} items at a time.`);
        return cur;
      }
      return [...cur, p];
    });
  }

  function addTypical() {
    setError(null);
    setPicked((cur) => {
      const next = [...cur];
      for (const t of typical) if (!next.some((c) => key(c) === key(t)) && next.length < MAX_ITEMS) next.push(t);
      return next;
    });
  }

  async function openFridge(items: Picked[] = picked) {
    if (items.length === 0) {
      setError("Tap a version on a shelf, or try A typical stack.");
      return;
    }
    setLoading(true);
    setError(null);
    setCleaned(false);
    try {
      const r = await fetch("/api/fridge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ items: items.map(({ service, item }) => ({ service, item })) }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error ?? "The fridge is taking a moment. Please try again.");
      const res = data as FridgeResult;
      res.labels = [...(res.labels ?? [])].sort((a, b) => STATE_RANK[a.state] - STATE_RANK[b.state]);
      setResult(res);
      loadStats();
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          block: "start",
        }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The fridge is taking a moment. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function clean() {
    setCleaned(true);
    setTimeout(() => calmRef.current?.focus(), 50);
  }

  const past = result ? toNumber(result.past_their_best) : 0;
  const total = result ? toNumber(result.monthly_cost_usd) : 0;

  return (
    <>
      <section id="pick" className={s.pick} aria-labelledby="pick-title">
        <div className={s.pickHead}>
          <h2 id="pick-title" className={s.h2}>
            What is in your fridge?
          </h2>
          <p className={s.lede}>Tap a service, then the version you run. No AWS account needed.</p>
          <button
            type="button"
            className={s.secondary}
            data-testid="typical-stack"
            onClick={addTypical}
            disabled={!catalog || typical.length === 0}
          >
            A typical stack
          </button>
          {catalog && typical.length > 0 && (
            <p className={s.hint}>Adds {typical.map((t) => t.display_name).join(", ")}.</p>
          )}
        </div>

        {catalogError && (
          <div className={s.notice} role="status">
            <p>{catalogError}</p>
            <button type="button" className={s.secondary} onClick={loadCatalog}>
              Try again
            </button>
          </div>
        )}
        {!catalog && !catalogError && <p className={s.hint}>Stocking the shelves...</p>}
        {catalog && catalog.length === 0 && (
          <p className={s.hint}>The shelves are being stocked. Please try again in a minute.</p>
        )}

        <div className={s.shelves}>
          {catalog?.map((sh) => (
            <div key={sh.shelf} className={s.shelf}>
              <h3 className={s.shelfName}>{sh.shelf}</h3>
              <ul className={s.services}>
                {sh.services.map((sv) => {
                  const open = openService === sv.service;
                  const count = sv.items.filter((it) => pickedKeys.has(key({ service: sv.service, item: it.item }))).length;
                  const panelId = `svc-${sv.service.replace(/[^a-z0-9]/gi, "-")}`;
                  return (
                    <li key={sv.service} className={s.serviceItem}>
                      <button
                        type="button"
                        className={s.serviceBtn}
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => setOpenService(open ? null : sv.service)}
                      >
                        <span>{sv.service}</span>
                        <span className={s.serviceMeta}>
                          {count > 0 ? `${count} in fridge` : `${sv.items.length} ${plural(sv.items.length, "version", "versions")}`}
                        </span>
                      </button>
                      {open && (
                        <div id={panelId} className={s.chips} role="group" aria-label={`${sv.service} versions`}>
                          {sv.items.map((it) => {
                            const p = { service: sv.service, item: it.item, display_name: it.display_name };
                            const on = pickedKeys.has(key(p));
                            return (
                              <button
                                key={it.item}
                                type="button"
                                className={s.chip2}
                                aria-pressed={on}
                                onClick={() => toggle(p)}
                              >
                                {it.display_name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className={s.dock}>
        <div className={s.dockInner}>
          <div className={s.tray} aria-live="polite">
            {picked.length === 0 ? (
              <span className={s.trayEmpty}>Your fridge is empty.</span>
            ) : (
              <ul className={s.trayList} aria-label="In your fridge">
                {picked.map((p) => (
                  <li key={key(p)}>
                    <button type="button" className={s.trayItem} onClick={() => toggle(p)} aria-label={`Remove ${p.display_name}`}>
                      {p.display_name}
                      <span aria-hidden="true" className={s.x}>
                        x
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            className={s.primary}
            data-testid="open-fridge"
            onClick={() => openFridge()}
            disabled={loading}
          >
            {loading ? "Opening..." : "Open the fridge"}
          </button>
        </div>
        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}
      </div>

      <section ref={resultsRef} className={s.results} aria-labelledby="fridge-title" hidden={!result && !loading} aria-busy={loading}>
        {loading && !result && (
          <>
            <h2 className={s.h2}>Opening your fridge</h2>
            <ul className={s.skeleton} aria-label="Loading labels">
              <li className={s.skelCard} />
              <li className={s.skelCard} />
            </ul>
          </>
        )}
        {result && (
          <>
            <h2 id="fridge-title" className={s.h2}>
              Your fridge
            </h2>
            <p className={s.summary} data-testid="summary" aria-live="polite">
              {past} {plural(past, "item", "items")} past {plural(past, "its", "their")} best. {fmtUsd(total)} a month to save.
            </p>
            {result.labels.length < toNumber(result.items) || result.labels.length === 0 ? (
              <p className={s.hint}>No AWS date on file for some items yet.</p>
            ) : null}
            <div className={s.actions}>
              {!cleaned ? (
                <button type="button" className={s.primary} data-testid="clean-fridge" onClick={clean}>
                  Clean my fridge
                </button>
              ) : (
                <button type="button" className={s.secondary} onClick={() => setCleaned(false)}>
                  Show the labels again
                </button>
              )}
            </div>
            {cleaned && (
              <div ref={calmRef} tabIndex={-1} className={s.calm} role="status">
                <div className={s.calmIcon}>
                  <StateIcon state="fresh" size={32} />
                </div>
                <p className={s.calmTitle}>Fresh. Enjoy your dinner.</p>
                <p>
                  Every item now shows its fresh swap. The fixes are on each label: run them in your own account when you
                  are ready.
                </p>
              </div>
            )}
            <ol className={s.fridge} data-cleaned={cleaned} aria-label="Labels">
              {result.labels.map((l, i) => (
                <Label key={key(l)} label={l} index={i} />
              ))}
            </ol>
          </>
        )}
      </section>

      <p className={s.proof}>
        {stats
          ? `${stats.facts} AWS dates, served from production, ${stats.fridges_checked_today} ${plural(
              stats.fridges_checked_today,
              "fridge",
              "fridges",
            )} checked today`
          : "AWS dates, served from production"}
      </p>
    </>
  );
}
