import { useEffect } from "react";
import Page from "./Page";
import * as s from "../lib/styles";

export const CONTACT_EMAIL = "hello@thetravelinglink.com";
export const EFFECTIVE_DATE = "December 14, 2026";

// Shared layout for the Terms and Privacy pages
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <Page>
      <h1 className="text-4xl font-extrabold leading-none tracking-tight">{title}</h1>
      <p className={`mt-2 ${s.note}`}>Effective {EFFECTIVE_DATE}</p>
      <div className="mt-6 space-y-8">{children}</div>
    </Page>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-extrabold">{title}</h2>
      <div className="mt-2 space-y-3 leading-relaxed text-ink/80">{children}</div>
    </section>
  );
}

export function List({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5">{children}</ul>;
}

export function Email() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className={s.link}>
      {CONTACT_EMAIL}
    </a>
  );
}
