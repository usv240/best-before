import Fridge from "../components/Fridge";
import s from "../components/fridge.module.css";

const AMPLIFY_ROWS = [
  {
    what: "Amplify Hosting",
    how: (
      <>
        The live site on a global CDN, a preview environment for every change and a production environment for judges (
        <a href="https://best-before.amplify.app">best-before.amplify.app</a>).
      </>
    ),
    why: "Shipped live in minutes and stays up.",
  },
  {
    what: "Amplify managed Postgres",
    how: "100 lifecycle facts for 11 AWS services, each with its AWS source link and checked date.",
    why: "Facts live in a database, not in code.",
  },
  {
    what: "Postgres functions through the Amplify data API",
    how: (
      <>
        <code>label_for</code> and <code>check_fridge</code>: the database decides every state, countdown and dollar figure.
      </>
    ),
    why: "The browser never invents a date.",
  },
  {
    what: "Guest access with row-level security",
    how: "Anyone can try it with no account; nobody can change the facts.",
    why: "Protections built in.",
  },
  {
    what: "Preview vs production and one-step rollback",
    how: "Rollback takes 5 s, measured in practice.",
    why: "Safe releases during a 60-minute build.",
  },
];

export default function Home() {
  return (
    <main className={s.page}>
      <header className={s.hero}>
        <p className={s.eyebrow}>Your cloud fridge</p>
        <h1 className={s.title}>Best Before</h1>
        <p className={s.hook}>
          Every AWS version has a best-before date. See what is past its best, what it costs, and clean it before dinner.
        </p>
        <p className={s.lead}>
          Since Dec 2, 2026, every Amazon EKS cluster still on Kubernetes 1.34 pays <strong>$0.60 an hour</strong> for its
          control plane instead of $0.10: about <strong>$365 a month extra</strong> per cluster.
        </p>
        <p className={s.leadNote}>6x the control plane fee: $0.60 vs $0.10 per cluster-hour.</p>
        <div className={s.heroActions}>
          <a href="#pick" className={s.primary}>
            Check what is in your fridge
          </a>
        </div>
      </header>

      <Fridge />

      <section className={s.amplify} aria-labelledby="amplify-title">
        <h2 id="amplify-title" className={s.h2}>
          Built and shipped on AWS Amplify
        </h2>
        <p className={s.lede}>One Amplify app: the site, the database and the rules that decide every date.</p>
        <ol className={s.amplifyList}>
          {AMPLIFY_ROWS.map((row) => (
            <li key={row.what} className={s.amplifyRow}>
              <h3 className={s.amplifyWhat}>{row.what}</h3>
              <p className={s.amplifyHow}>{row.how}</p>
              <p className={s.amplifyWhy}>
                <span>Why</span> {row.why}
              </p>
            </li>
          ))}
        </ol>
        <p className={s.amplifyNote}>
          Every AWS version has a best-before date. Nobody sees it coming: dates are spread across many AWS pages and copied
          trackers go stale. Best Before puts them on one label, with the cost of waiting and the exact fix.
        </p>
      </section>

      <footer className={s.footer}>
        <p>The database decides every date. Every label links to AWS&apos;s own page.</p>
        <p>Built at the AWS re:Invent 2026 Builder Loft on AWS Amplify.</p>
      </footer>
    </main>
  );
}
