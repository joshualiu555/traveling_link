import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";

// How long after tapping submit we'll still post automatically once sign-in finishes
const PENDING_MS = 10 * 60 * 1000;

export function saveDraft(key: string, data: object) {
  sessionStorage.setItem(key, JSON.stringify({ ...data, savedAt: Date.now() }));
}

export function takeDraft<T>(key: string): (T & { savedAt?: number }) | null {
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  sessionStorage.removeItem(key);
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

type Pending = { since: number; restored: boolean };

// Posts the form automatically once sign-in finishes, but only if:
// - sign-in finishes within 10 minutes of tapping submit,
// - the form hasn't been edited since (call cancel() on edits), and
// - after a page reload (Google sign-in), the person actually came back signed in.
export function useSubmitAfterSignIn(submit: () => void) {
  const { isLoaded, isSignedIn } = useAuth();
  const [pending, setPending] = useState<Pending | null>(null);

  // Always call the latest submit, which sees the latest form values
  const submitRef = useRef(submit);
  useLayoutEffect(() => {
    submitRef.current = submit;
  });

  useEffect(() => {
    if (!pending || !isLoaded) return;
    if (Date.now() - pending.since > PENDING_MS) {
      setPending(null);
    } else if (isSignedIn) {
      setPending(null);
      submitRef.current();
    } else if (pending.restored) {
      // Came back from Google without finishing sign-in: keep the draft, don't post later
      setPending(null);
    }
  }, [pending, isLoaded, isSignedIn]);

  // Call when opening sign-in from the submit button
  const arm = useCallback(() => setPending({ since: Date.now(), restored: false }), []);
  // Call when a saved draft has been put back into the form after a reload
  const armRestored = useCallback(
    (savedAt: number | undefined) => setPending({ since: savedAt ?? 0, restored: true }),
    []
  );
  const cancel = useCallback(() => setPending(null), []);

  return { arm, armRestored, cancel };
}
