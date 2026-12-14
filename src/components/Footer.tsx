import { useState } from "react";
import { Link } from "react-router";
import { useApi } from "../lib/api";
import * as s from "../lib/styles";

function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const { api } = useApi();

  async function send() {
    setError("");
    if (message.trim().length < 5) {
      setError("Tell us a little more about what happened");
      return;
    }
    setStatus("sending");
    const res = await api("/api/feedback", { message, page: window.location.pathname });
    if (!res.ok) {
      setStatus("idle");
      setError(res.error);
      return;
    }
    setStatus("done");
  }

  return (
    <div role="dialog" aria-label="Send feedback" className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-2xl bg-white p-6">
        {status === "done" ? (
          <>
            <h2 className="text-xl font-extrabold">Thanks for the feedback</h2>
            <p className={`mt-2 ${s.note}`}>
              It goes straight to the person who makes The Traveling Link.
            </p>
            <button className={`mt-5 ${s.primaryButton}`} onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            <h2 className="text-xl font-extrabold">Send feedback</h2>
            <p className={`mt-1 ${s.note}`}>Found a bug, or have an idea? Tell us what happened.</p>

            <label className={`mt-4 ${s.label}`} htmlFor="fb-message">What happened?</label>
            <textarea
              id="fb-message"
              rows={5}
              className={s.input}
              placeholder="I tapped Add to journey and nothing happened"
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />

            {error && <p className={s.errorBox}>{error}</p>}

            <div className="mt-5 flex gap-3">
              <button className={s.secondaryButton} onClick={onClose}>Cancel</button>
              <button className={s.primaryButton} onClick={send} disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Send"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Footer() {
  const [open, setOpen] = useState(false);

  return (
    <footer className="mx-auto max-w-md px-5 pb-10 pt-4 text-sm text-ink/50">
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <button type="button" onClick={() => setOpen(true)} className="underline underline-offset-4 hover:text-ink">
          Send feedback
        </button>
        <Link to="/terms" className="underline underline-offset-4 hover:text-ink">Terms</Link>
        <Link to="/privacy" className="underline underline-offset-4 hover:text-ink">Privacy</Link>
      </div>
      {open && <FeedbackDialog onClose={() => setOpen(false)} />}
    </footer>
  );
}

export default Footer;