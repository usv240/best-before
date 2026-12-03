"use client";

import { useState } from "react";
import type { FridgeLabel } from "../lib/types";
import { fmtDate, fmtUsd, relDays, STATE_WORDS, toNumber } from "../lib/format";
import StateIcon from "./StateIcon";
import s from "./fridge.module.css";

function bandText(l: FridgeLabel): string {
  const bb = fmtDate(l.best_before);
  switch (l.state) {
    case "fresh":
      return l.best_before ? `Fresh until ${bb}` : "Fresh";
    case "use_soon":
      return `Use soon: best before ${bb}, ${relDays(l.days_to_best_before)}`;
    case "past_best_before":
      return `Past best before: ${relDays(l.days_to_best_before)}`;
    default:
      return `Past use by: ${relDays(l.days_to_use_by)}`;
  }
}

function CopyLine({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={s.fixLine}>
      <span className={s.fixKind}>{label}</span>
      <code className={s.code}>{text}</code>
      <button
        type="button"
        className={s.copy}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          } catch {
            setCopied(false);
          }
        }}
        aria-label={`Copy ${label}`}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export default function Label({ label: l, index }: { label: FridgeLabel; index: number }) {
  const cost = toNumber(l.monthly_cost_usd);
  const bb = fmtDate(l.best_before);
  const ub = fmtDate(l.use_by);
  const name = `${l.display_name}, ${l.service}. ${STATE_WORDS[l.state]}. Best before ${bb}. Use by ${ub}.${
    cost > 0 ? ` ${fmtUsd(cost)} a month to save.` : ""
  }`;

  return (
    <li
      data-testid="label"
      data-state={l.state}
      className={`${s.label} ${s[l.state]}`}
      style={{ ["--i" as string]: index }}
      aria-label={name}
    >
      <div className={s.face}>
        <div className={s.band}>
          <StateIcon state={l.state} />
          <span>{bandText(l)}</span>
        </div>
        <div className={s.labelBody}>
          <p className={s.service}>{l.service}</p>
          <h3 className={s.itemName}>{l.display_name}</h3>
          <dl className={s.dates}>
            <div className={s.row}>
              <dt>Best before</dt>
              <dd>
                <span className={s.date}>{bb}</span>
                {l.days_to_best_before !== null && (
                  <span className={s.rel}>
                    {l.days_to_best_before < 0 ? "past best before: " : ""}
                    {relDays(l.days_to_best_before)}
                  </span>
                )}
              </dd>
            </div>
            {l.best_before_event && <p className={s.event}>{l.best_before_event}</p>}
            <div className={s.row}>
              <dt>Use by</dt>
              <dd>
                <span className={s.date}>{ub}</span>
                {l.days_to_use_by !== null && <span className={s.rel}>{relDays(l.days_to_use_by)}</span>}
              </dd>
            </div>
            {l.use_by_event && <p className={s.event}>{l.use_by_event}</p>}
          </dl>
          <div className={s.thick} />
          <p className={s.consequence}>{l.consequence}</p>
          <div className={s.row}>
            <span className={s.rowHead}>Cost of waiting</span>
            <span className={s.cost}>{cost > 0 ? `${fmtUsd(cost)} a month` : "$0 a month"}</span>
          </div>
          {l.cost_assumptions && (
            <p className={s.chip}>
              <span className={s.chipHead}>Assumes</span> {l.cost_assumptions}
            </p>
          )}
          {l.replacement && (
            <div className={s.row}>
              <span className={s.rowHead}>Fresh swap</span>
              <span className={s.swap}>{l.replacement}</span>
            </div>
          )}
          {(l.fix_cli || l.fix_cfn) && (
            <div className={s.fix}>
              <p className={s.rowHead}>The fix</p>
              {l.fix_cli && <CopyLine label="CLI" text={l.fix_cli} />}
              {l.fix_cfn && <CopyLine label="CloudFormation" text={l.fix_cfn} />}
            </div>
          )}
          <p className={s.source}>
            <a href={l.source_url} target="_blank" rel="noreferrer">
              AWS source page
            </a>{" "}
            checked {fmtDate(l.checked) === "No AWS date on file" ? "Dec 2, 2026" : fmtDate(l.checked)}
          </p>
        </div>
      </div>

      <div className={`${s.face} ${s.fresh} ${s.swapFace}`} aria-hidden="true">
        <div className={s.band}>
          <StateIcon state="fresh" />
          <span>Fresh swap</span>
        </div>
        <div className={s.labelBody}>
          <p className={s.service}>{l.service}</p>
          <h3 className={s.itemName}>{l.replacement ?? l.display_name}</h3>
          <p className={s.consequence}>Swapped from {l.display_name}. Run the fix in your own account when you are ready.</p>
          {l.fix_cli && <code className={s.code}>{l.fix_cli}</code>}
        </div>
      </div>
    </li>
  );
}
