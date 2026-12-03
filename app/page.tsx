import Fridge from "../components/Fridge";
import s from "../components/fridge.module.css";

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

      <footer className={s.footer}>
        <p>The database decides every date. Every label links to AWS&apos;s own page.</p>
        <p>Built at the AWS re:Invent 2026 Builder Loft on AWS Amplify.</p>
      </footer>
    </main>
  );
}
