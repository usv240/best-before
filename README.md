# Best Before: open your cloud fridge before dinner

Every AWS version has a best-before date. Open your cloud fridge, see what is past its best and what it costs, and clean it before dinner.

**Live app:** https://best-before.amplify.app | **Demo video (61 s):** https://youtu.be/usSmzPyj7E4 | Built and shipped on **AWS Amplify** at the AWS re:Invent 2026 Builder Loft ("Ship It Before Dinner").

| The fridge | One label | Cleaned |
| --- | --- | --- |
| ![Live fridge: 4 items past their best, $657 a month to save](docs/2-fridge.png) | ![A label: best before, use by, cost of waiting and the exact fix](docs/3-label.png) | ![Clean my fridge: fresh](docs/4-fresh.png) |

## The numbers

- Since Dec 2, 2026, every Amazon EKS cluster still on Kubernetes 1.34 pays $0.60 an hour for its control plane instead of $0.10: about $365 a month extra per cluster, and it cannot be turned off.
- About $292 a month extra for one Postgres 13 database in Extended Support (Multi-AZ db.r5.large, us-east-1, year 1 rate).
- 100 lifecycle dates for 11 AWS services, each from an official AWS page, checked Dec 2, 2026.
- 19% of Kubernetes hosts run on extended support (Datadog, Nov 2025, across AWS, Google and Azure).
- In services written in a language with an end-of-life version, 50% have an exploitable vulnerability, vs 37% (Datadog 2026).

## What it is

Food labels have two dates, and so does AWS. **Best before** is the end of standard support or deprecation. **Use by** is when updates are blocked or extended support ends. Best Before turns each thing you run (a Lambda runtime, a database engine, a Kubernetes version, an AI model, a server image) into a food label with both dates, the state in words, what happens next in plain English, the monthly cost of waiting, the exact fix, and a link to the AWS page the date came from. No AWS account needed.

It covers 11 AWS services today: AWS Lambda, Amazon RDS for PostgreSQL, Amazon RDS for MySQL, Amazon Aurora PostgreSQL, Amazon Aurora MySQL, Amazon EKS, Amazon Bedrock, Amazon Linux, Amazon ElastiCache, Amazon OpenSearch Service and AWS Elastic Beanstalk. The pattern extends to every AWS service that has versions.

## How to use it

1. Open the live app on your phone or laptop.
2. Tap what you run on each shelf, or tap "A typical stack" (python3.10, Postgres 13, EKS 1.34, Amazon Linux 2).
3. Read your fridge: the summary line shows how many items are past their best and the monthly cost, and each label gives one CLI command and one CloudFormation line to fix it.

## How it works

Every date, state and dollar is decided inside AWS Amplify, never in browser code.

```mermaid
flowchart LR
  U[You, on a phone or laptop] --> H[Amplify Hosting<br/>Next.js page]
  H --> R[Route handlers<br/>/api/catalog, /api/fridge, /api/stats]
  R --> D[Amplify data API<br/>guest role, row-level security]
  D --> P[Postgres functions<br/>label_for, check_fridge]
  P --> F[(facts table<br/>100 dates, each with an AWS source link)]
```

| AWS Amplify feature | What it does in Best Before |
| --- | --- |
| Amplify Hosting | Serves the Next.js app and its route handlers, preview then production |
| Managed Postgres | Holds the 100 sourced facts: both dates, consequence, fix, monthly cost, assumptions, source URL and checked date |
| Data API calling Postgres functions `label_for` and `check_fridge` | Decide every state (fresh, use soon, past best before, past use by), days left and dollar for the whole fridge in one call |
| Guest (anon) role with row-level security | Anyone can try it with no sign-in, and nobody can change the facts. Fridge checks are counted by a security definer function, so guests never write to a table |
| Preview and production environments, one-step rollback | Every change lands on preview first, then production. Rollback measured at 5 s in practice |

Schema and functions: [`migrations/20261203000805_fridge_schema.sql`](migrations/20261203000805_fridge_schema.sql).

## How the facts stay correct

- Every row in `facts` carries a `source_url` pointing to an official AWS page and a `checked` date (Dec 2, 2026).
- Every label shows that link and "checked Dec 2, 2026", and every dollar figure shows its assumptions.
- Why it matters: trackers that copy dates drift. cfn-lint issue #4888 lists earlier block dates than AWS's page for 18 runtimes, and a third-party tracker shows Feb and Mar 2027 for python3.10 while AWS's page says Jul 29 and Aug 31, 2027. Every date here links to AWS's own page.

## Deploy it yourself

You need the AWS CLI with Amplify Gen 3 and Node.js. Pass `--region` on every command.

```bash
# 1. Create the Amplify app (detects Next.js)
aws amplifygen3 create --name best-before --region us-west-2 --yes

# 2. Add the backend (managed Postgres, guest role, data API)
aws amplifygen3 local backend add --region us-west-2

# 3. Deploy to preview (creates the database and applies migrations)
aws amplifygen3 deploy --yes --region us-west-2

# 4. Deploy to production
aws amplifygen3 deploy -e production --yes --region us-west-2
```

At runtime Amplify injects `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`. Route handlers call `POST {URL}/rest/rpc/check_fridge` with the `apikey` header.

To run locally with a local backend (needs Docker): `npm install`, then `aws amplifygen3 local run`. Plain `npm run dev` without a backend shows a friendly "fridge is not connected yet" message.

## Test it

On the live app (https://best-before.amplify.app):

1. Tap **A typical stack**, then **Open the fridge**. Expect: "4 items past their best. $657 a month to save." with four labels: Python 3.10 (best before Oct 31, 2026; use by Aug 31, 2027), PostgreSQL 13 ($292 a month), Kubernetes 1.34 ($365 a month), Amazon Linux 2.
2. Open a label's source link: it goes to the AWS page the date came from.
3. Tap **Clean my fridge**: each item shows its fresh replacement and fix, then "Fresh. Enjoy your dinner."
4. Try a fresh version, for example Python 3.13: it shows Fresh with no cost.

From a terminal:

```bash
curl https://best-before.amplify.app/api/stats
# {"facts":100,"services":11,...}

curl -X POST https://best-before.amplify.app/api/fridge \
  -H "content-type: application/json" \
  -d '{"items":[{"service":"Amazon EKS","item":"1.34"}]}'
# past_their_best: 1, monthly_cost_usd: 365
```

## Reuse this pattern

"A label from official dates" fits any vendor, runtime, certificate or contract:

1. One table where every row has both dates, the consequence, the fix, the cost, a source URL and a checked date.
2. One Postgres function that turns an item and a day into a state, a countdown and a cost.
3. A guest role that can read the table and call the function, and nothing else.

Adding a version is one row in a migration.

## Next

Support every AWS service that has versions (today: 11 services and 100 sourced dates), refresh the facts nightly from awslabs/aws-service-eol-data, and export your fridge's dates to a calendar.

## References

- [Amazon EKS pricing](https://aws.amazon.com/eks/pricing/)
- [Amazon EKS Kubernetes versions](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html)
- [Amazon RDS for PostgreSQL pricing (Extended Support)](https://aws.amazon.com/rds/postgresql/pricing/)
- [Amazon RDS Extended Support charges](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/extended-support-charges.html)
- [AWS Lambda runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html)
- [Datadog: A 2025 look at real-world Kubernetes adoption](https://securitylabs.datadoghq.com/articles/a-2025-look-at-real-world-kubernetes-adoption/)
- [Datadog: State of DevSecOps 2026](https://www.datadoghq.com/state-of-devsecops/)
- [cfn-lint issue #4888](https://github.com/aws-cloudformation/cfn-lint/issues/4888)
- [aws/aws-cdk issue #29312](https://github.com/aws/aws-cdk/issues/29312)
- [awslabs/aws-service-eol-data](https://github.com/awslabs/aws-service-eol-data)

Built during the session at the AWS re:Invent 2026 Builder Loft with parallel Claude Code agents.
