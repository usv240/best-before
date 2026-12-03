# Best Before build contract (shared by every agent)

Plan: ../PLAN.md (locked). Facts: ../FACTS.md. Design: ../FUN-TWIST.md. Live preview: https://preview-avvf--best-before.amplify.app

## Stack
- Next.js 16.5 App Router, TypeScript, no Tailwind, deployed on AWS Amplify Gen 3 (us-west-2). **Never add `export const dynamic`** (breaks the build).
- Backend: managed Postgres via Amplify Gen 3. Schema and functions: `migrations/20261203000805_fridge_schema.sql` (tables `facts`, `launches`, `fridge_checks`; functions `item_state`, `label_for`, `check_fridge`, `fridge_stats`).
- Server code reads `process.env.AMPLIFY_BACKEND_URL` and `process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY` (injected by Amplify at runtime in each environment). Call the data API from route handlers only: `GET {URL}/rest/facts?select=...` and `POST {URL}/rest/rpc/check_fridge` with header `apikey: <key>` ONLY (never an Authorization header), `content-type: application/json`.
- Only the lead deploys (one deployment at a time per account). Agents never run `aws amplifygen3 deploy`, never push, never create repos.

## Files and owners
- `migrations/*_seed_*.sql`: seed agent (create with `aws amplifygen3 local migration create --description "seed facts" --region us-west-2`, then write SQL).
- `app/**`, `components/**`, `lib/**`: frontend agent.
- `README.md`, `../SUBMISSION.md`: writer agent.

## API the frontend builds (route handlers)
- `GET /api/catalog` -> facts grouped by shelf and service: `[{shelf, services:[{service, items:[{item, display_name, best_before, use_by}]}]}]` (from `/rest/facts?select=shelf,service,item,display_name,best_before,use_by&order=shelf,service,best_before`).
- `POST /api/fridge` body `{items:[{service,item}]}` -> proxies `rpc/check_fridge` (returns `{as_of, items, past_their_best, monthly_cost_usd, labels:[...]}`; each label has state fresh | use_soon | past_best_before | past_use_by, both dates, days_to_*, consequence, replacement, fix_cli, fix_cfn, monthly_cost_usd, cost_assumptions, source_url, checked).
- `GET /api/stats` -> proxies `rpc/fridge_stats`.

## Words (house style)
No emojis, no em dashes, positive and kind to AWS. Product name: Best Before. Exact strings from ../PLAN.md "Fact strings to use exactly". Every label shows both dates, the state in words, the source link and "checked Dec 2, 2026". Every dollar figure shows its assumptions.
