import { useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import { useAuth, useClerk } from "@clerk/react";
import PassItOn from "../components/PassItOn";
import { saveDraft, takeDraft } from "../lib/draft";

const DRAFT_KEY = "draft:home";

type HomeDraft = {
  prompt: string;
  name: string;
  text: string;
  maxHops: string;
  endsAt: string;
  maxChildren: string;
  hideUntilEnd: boolean;
  hadPhoto: boolean;
};

function oneWeekFromNow() {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function Home() {
  const [prompt, setPrompt] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  const [maxHops, setMaxHops] = useState("");
  const [endsAt, setEndsAt] = useState(oneWeekFromNow());
  const [maxChildren, setMaxChildren] = useState("1");
  const [hideUntilEnd, setHideUntilEnd] = useState(true);

  const [photo, setPhoto] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { isSignedIn, isLoaded } = useAuth();
  const clerk = useClerk();
  const [pendingSubmit, setPendingSubmit] = useState(false);

  // If the page reloaded during sign-in (e.g. Google), refill the form
  useEffect(() => {
    const d = takeDraft<HomeDraft>(DRAFT_KEY);
    if (!d) return;

    setPrompt(d.prompt);
    setName(d.name);
    setText(d.text);
    setMaxHops(d.maxHops);
    setEndsAt(d.endsAt);
    setMaxChildren(d.maxChildren);
    setHideUntilEnd(d.hideUntilEnd);

    if (d.hadPhoto) {
      setError("You're signed in! Please pick your photo again, then tap Start journey.");
    } else {
      setPendingSubmit(true);
    }
  }, []);

  // After signing in, finish creating the journey automatically
  useEffect(() => {
    if (isSignedIn && pendingSubmit) {
      setPendingSubmit(false);
      sessionStorage.removeItem(DRAFT_KEY);
      handleSubmit();
    }
  }, [isSignedIn, pendingSubmit]);

  function openSignInHere() {
    const here = window.location.pathname;
    clerk.openSignIn({
      withSignUp: true,
      forceRedirectUrl: here,
      signUpForceRedirectUrl: here,
      appearance: { elements: { footerAction: { display: "none" } } },
    });
  }

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");

    if (!prompt || !name) {
      setError("Add a prompt and your name first");
      return;
    }
    if (!text && !photo) {
      setError("Add some text or a photo");
      return;
    }

    if (!isLoaded) return;
    if (!isSignedIn) {
      saveDraft(DRAFT_KEY, {
        prompt, name, text, maxHops, endsAt, maxChildren, hideUntilEnd,
        hadPhoto: !!photo,
      });
      setPendingSubmit(true);
      openSignInHere();
      return;
    }

    let photoUrl: string | null = null;

    if (photo) {
      try {
        setUploading(true);
        const blob = await upload(photo.name, photo, {
          access: "public",
          handleUploadUrl: "/api/upload",
          clientPayload: "new",
        });
        photoUrl = blob.url;
      } catch (err) {
        setError((err as Error).message || "Photo upload failed");
        setUploading(false);
        return;
      }
    }

    const res = await fetch("/api/journeys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        name,
        text,
        maxHops,
        endsAt: new Date(endsAt).toISOString(),
        maxChildren,
        hideUntilEnd,
        photoUrl,
      }),
    });
    const data = await res.json();
    setUploading(false);

    if (!res.ok) {
      setError(data.error);
      return;
    }
    setLink(window.location.origin + data.link);
  }

  if (link) {
    return (
      <main>
        <h1>Your journey has started!</h1>
        <p>Send this link to someone:</p>
        <PassItOn link={link} prompt={prompt} />
        <p>
          <a href={"/r/" + link.split("/j/")[1]}>
            {hideUntilEnd
              ? "Your reveal page (unlocks when the journey ends)"
              : "See the journey so far"}
          </a>
        </p>
      </main>
    );
  }

  return (
    <main>
      <h1>The Traveling Link</h1>
      <form onSubmit={handleSubmit}>
        <input placeholder="Prompt (e.g. Share a favorite memory)" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <textarea placeholder="Your contribution" value={text} onChange={(e) => setText(e.target.value)} />
        <input
          type="file"
          accept="image/jpeg, image/png, image/webp"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
        />

        <label>
          Ends at
          <input type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </label>
        <label>
          End early after this many contributions (optional)
          <input type="number" min="2" value={maxHops} onChange={(e) => setMaxHops(e.target.value)} />
        </label>
        <label>
          Each person can pass it to
          <select value={maxChildren} onChange={(e) => setMaxChildren(e.target.value)}>
            <option value="1">1 person (a chain)</option>
            <option value="2">2 people</option>
            <option value="3">3 people</option>
            <option value="4">4 people</option>
            <option value="5">5 people</option>
            <option value="unlimited">Unlimited (good for group chats)</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={hideUntilEnd}
            onChange={(e) => setHideUntilEnd(e.target.checked)}
          />
          Keep contributions hidden until the journey ends
        </label>

        {isLoaded && !isSignedIn && (
          <p>You'll sign in with your email when you start the journey. No spam, ever.</p>
        )}

        <button type="submit" disabled={uploading}>
          {uploading ? "Uploading..." : "Start journey"}
        </button>
      </form>
      {error && <p>{error}</p>}
    </main>
  );
}

export default Home;