import { useEffect, useState } from "react";
import Page from "../components/Page";
import * as s from "../lib/styles";

type ReviewItem = {
  id: string;
  name: string;
  anonymous: boolean;
  text: string | null;
  photoUrl: string | null;
  hidden: boolean;
  userId: string | null;
  prompt: string;
  reportCount: number;
  reasons: Record<string, number>;
  createdAt: string;
};

type FeedbackItem = {
  id: string;
  userId: string | null;
  email: string | null;
  message: string;
  page: string | null;
  device: string | null;
  createdAt: string;
};

function Admin() {
  const [items, setItems] = useState<ReviewItem[] | null>(null);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [error, setError] = useState("");

  // ---------- Loading ----------

  async function load() {
    const res = await fetch("/api/admin/reports");
    const data = await res.json().catch(() => ({ error: "Couldn't load reports" }));
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setItems(data.items);
  }

  async function loadFeedback() {
    const res = await fetch("/api/admin/feedback");
    if (!res.ok) return;
    const data = await res.json().catch(() => ({ items: [] }));
    setFeedback(data.items ?? []);
  }

  useEffect(() => {
    load();
    loadFeedback();
  }, []);

  // ---------- Actions ----------

  async function act(item: ReviewItem, action: "restore" | "remove" | "ban") {
    const warnings = {
      restore: "Restore this contribution and clear its reports?",
      remove: "Remove this contribution for good? Its text and photo will be deleted.",
      ban: "Remove this contribution AND ban this account? They won't be able to sign in again.",
    };
    if (!window.confirm(warnings[action])) return;

    const res = await fetch("/api/admin/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contributionId: item.id, action }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: "Something went wrong" }));
      alert(data.error);
      return;
    }
    load();
  }

  async function resolveFeedback(id: string) {
    const res = await fetch("/api/admin/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      alert("Couldn't mark that as done. Please try again.");
      return;
    }
    loadFeedback();
  }

  // ---------- What the page shows ----------

  if (error) {
    return (
      <Page>
        <p className={s.errorBox}>{error}</p>
      </Page>
    );
  }

  if (!items) {
    return (
      <Page>
        <p className={s.note}>Loading…</p>
      </Page>
    );
  }

  return (
    <Page>
      <h1 className="mb-6 text-3xl font-extrabold">Reports</h1>

      {items.length === 0 && <p>Nothing to review right now.</p>}

      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.id} className="rounded-2xl bg-white p-5">
            <p className={s.note}>In "{item.prompt}"</p>
            <p className="mt-1 font-extrabold">
              {item.name}
              {item.anonymous && <span className={`ml-2 ${s.note}`}>(posted anonymously)</span>}
            </p>

            {item.photoUrl && (
              <img src={item.photoUrl} alt="" className="mt-3 max-h-48 rounded-xl border border-mist" />
            )}
            {item.text && <p className="mt-3 whitespace-pre-line">{item.text}</p>}

            <p className="mt-3 text-sm font-semibold">
              {item.reportCount} {item.reportCount === 1 ? "report" : "reports"}
              {item.hidden && <span className="ml-2 text-red-700">Hidden</span>}
            </p>
            <p className={s.note}>
              {Object.entries(item.reasons)
                .map(([reason, n]) => `${reason} (${n})`)
                .join(", ")}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className="rounded-full border-2 border-ink px-4 py-2 text-sm font-semibold"
                onClick={() => act(item, "restore")}
              >
                Restore
              </button>
              <button
                className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white"
                onClick={() => act(item, "remove")}
              >
                Remove
              </button>
              {item.userId && (
                <button
                  className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white"
                  onClick={() => act(item, "ban")}
                >
                  Remove and ban
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mb-4 mt-12 text-2xl font-extrabold">Feedback</h2>

      {feedback.length === 0 && <p>No open feedback.</p>}

      <ul className="space-y-4">
        {feedback.map((f) => (
          <li key={f.id} className="rounded-2xl bg-white p-5">
            <p className="whitespace-pre-line">{f.message}</p>
            <p className={`mt-3 ${s.note}`}>
              {new Date(f.createdAt).toLocaleString()}
              {f.page && `, on ${f.page}`}
            </p>
            {f.userId && <p className="text-xs text-ink/40">Account: {f.userId}</p>}
            {f.device && <p className="mt-1 truncate text-xs text-ink/40">{f.device}</p>}
            <button
              className="mt-3 rounded-full border-2 border-ink px-4 py-2 text-sm font-semibold"
              onClick={() => resolveFeedback(f.id)}
            >
              Mark as done
            </button>
          </li>
        ))}
      </ul>
    </Page>
  );
}

export default Admin;