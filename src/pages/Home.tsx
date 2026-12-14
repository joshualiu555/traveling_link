import { useEffect, useState } from "react";
import { useAuth, useClerk } from "@clerk/react";
import PassItOn from "../components/PassItOn";
import Page from "../components/Page";
import Stop from "../components/Stop";
import LegalNotice from "../components/LegalNotice";
import LocationField, { type Place } from "../components/LocationField";
import { saveDraft, takeDraft, useSubmitAfterSignIn } from "../lib/draft";
import { useApi } from "../lib/api";
import { uploadPhoto } from "../lib/photo";
import * as s from "../lib/styles";

const DRAFT_KEY = "draft:home";
const EMPTY_PLACE: Place = { city: "", country: "" };

type HomeDraft = {
  prompt: string;
  name: string;
  anonymous: boolean;
  text: string;
  maxHops: string;
  endsAt: string;
  maxChildren: string;
  hideUntilEnd: boolean;
  hadPhoto: boolean;
  place: Place;
};

function oneWeekFromNow() {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function Home() {
  const [prompt, setPrompt] = useState("");
  const [name, setName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  const [maxHops, setMaxHops] = useState("");
  const [endsAt, setEndsAt] = useState(oneWeekFromNow());
  const [maxChildren, setMaxChildren] = useState("1");
  const [hideUntilEnd, setHideUntilEnd] = useState(true);

  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [place, setPlace] = useState<Place>(EMPTY_PLACE);

  const { isSignedIn, isLoaded } = useAuth();
  const clerk = useClerk();
  const { api, authHeaders } = useApi();
  const { arm: armAutoSubmit, armRestored, cancel: cancelAutoSubmit } = useSubmitAfterSignIn(() => handleSubmit());

  // If the page reloaded during sign-in (e.g. Google), refill the form
  useEffect(() => {
    const d = takeDraft<HomeDraft>(DRAFT_KEY);
    if (!d) return;

    setPrompt(d.prompt);
    setName(d.name);
    setAnonymous(d.anonymous ?? false);
    setText(d.text);
    setMaxHops(d.maxHops);
    setEndsAt(d.endsAt);
    setMaxChildren(d.maxChildren);
    setHideUntilEnd(d.hideUntilEnd);
    setPlace({ ...EMPTY_PLACE, ...d.place });

    if (d.hadPhoto) {
      setError("You're signed in! Please pick your photo again, then tap Start journey.");
    } else {
      armRestored(d.savedAt);
    }
  }, [armRestored]);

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
    if (submitting) return;
    setError("");

    if (!prompt.trim() || (!anonymous && !name.trim())) {
      setError("Add a prompt and your name, or post anonymously");
      return;
    }
    if (!text.trim() && !photo) {
      setError("Add some text or a photo");
      return;
    }
    const end = new Date(endsAt);
    if (isNaN(end.getTime())) {
      setError("Pick an end date");
      return;
    }

    if (!isLoaded) {
      setError("Still loading. Please try again in a moment.");
      return;
    }
    if (!isSignedIn) {
      saveDraft(DRAFT_KEY, {
        prompt, name, anonymous, text, maxHops, endsAt, maxChildren, hideUntilEnd,
        hadPhoto: !!photo,
        place,
      });
      armAutoSubmit();
      openSignInHere();
      return;
    }

    sessionStorage.removeItem(DRAFT_KEY);
    setSubmitting(true);
    try {
      let photoPath: string | null = null;
      if (photo) {
        setUploading(true);
        try {
          photoPath = await uploadPhoto(photo, "new", await authHeaders());
        } catch (err) {
          setError((err as Error).message || "Photo upload failed");
          return;
        } finally {
          setUploading(false);
        }
      }

      const res = await api<{ link: string }>("/api/journeys", {
        prompt,
        name,
        anonymous,
        text,
        maxHops,
        endsAt: end.toISOString(),
        maxChildren,
        hideUntilEnd,
        photoPath,
        city: place.city,
        country: place.country,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }
      setLink(window.location.origin + res.data.link);
    } finally {
      setSubmitting(false);
    }
  }

  if (link) {
    return (
      <Page>
        <Stop>
          <h1 className="text-3xl font-extrabold leading-tight">Your journey has started</h1>
          <p className={`mt-2 ${s.note}`}>"{prompt}"</p>
        </Stop>
        <Stop here last>
          <p className="mb-3 font-semibold">Send your link to the first person.</p>
          <PassItOn link={link} prompt={prompt} />
          <p className="mt-5">
            <a className={s.link} href={"/r/" + link.split("/j/")[1]}>
              {hideUntilEnd ? "Your reveal page (opens when the journey ends)" : "See the journey so far"}
            </a>
          </p>
        </Stop>
      </Page>
    );
  }

  return (
    <Page>
      <h1 className="text-4xl font-extrabold leading-none tracking-tight">The Traveling Link</h1>
      <p className="mt-3 text-lg text-ink/70">
        Start something, pass it to a friend, and see how far it travels.
      </p>

      <form onSubmit={handleSubmit} onChange={cancelAutoSubmit} className="mt-10">
        <Stop>
          <label className={s.label} htmlFor="prompt">Your prompt</label>
          <input
            id="prompt"
            className={s.input}
            placeholder="Share the best part of your day"
            maxLength={200}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
        </Stop>

        <Stop>
          <label className={s.label} htmlFor="name">Your name</label>
          <input
            id="name"
            className={`${s.input} disabled:bg-paper disabled:text-ink/40`}
            value={anonymous ? "" : name}
            placeholder={anonymous ? "Posting anonymously" : ""}
            disabled={anonymous}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
          />
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-route"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
            />
            Post anonymously
          </label>

          <label className={`mt-4 ${s.label}`} htmlFor="text">The first piece</label>
          <textarea
            id="text"
            rows={4}
            className={s.input}
            placeholder="Write your answer to the prompt"
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <input
            type="file"
            accept="image/jpeg, image/png, image/webp"
            className={s.fileInput}
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          />

          <LocationField place={place} onChange={setPlace} />
        </Stop>

        <Stop>
          <p className={s.label}>How it travels</p>

          <label className={`mt-3 ${s.note}`} htmlFor="endsAt">Ends at</label>
          <input
            id="endsAt"
            type="datetime-local"
            required
            className={s.input}
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
          />

          <label className={`mt-3 block ${s.note}`} htmlFor="maxHops">
            End early after this many contributions (optional)
          </label>
          <input
            id="maxHops"
            type="number"
            min="2"
            className={s.input}
            value={maxHops}
            onChange={(e) => setMaxHops(e.target.value)}
          />

          <label className={`mt-3 block ${s.note}`} htmlFor="maxChildren">
            Each person can pass it to
          </label>
          <select
            id="maxChildren"
            className={s.input}
            value={maxChildren}
            onChange={(e) => setMaxChildren(e.target.value)}
          >
            <option value="1">1 person (a chain)</option>
            <option value="2">2 people</option>
            <option value="3">3 people</option>
            <option value="4">4 people</option>
            <option value="5">5 people</option>
            <option value="unlimited">Unlimited (good for group chats)</option>
          </select>

          <label className="mt-4 flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-route"
              checked={hideUntilEnd}
              onChange={(e) => setHideUntilEnd(e.target.checked)}
            />
            <span>Keep contributions hidden until the journey ends</span>
          </label>
        </Stop>

        <Stop here last>
          {isLoaded && !isSignedIn && (
            <p className={`mb-3 ${s.note}`}>
              You'll sign in with your email when you start the journey. No spam, ever.
            </p>
          )}
          <button type="submit" disabled={submitting} className={s.primaryButton}>
            {uploading ? "Uploading..." : submitting ? "Starting..." : "Start journey"}
          </button>
          <LegalNotice />
          {error && <p className={s.errorBox}>{error}</p>}
        </Stop>
      </form>
    </Page>
  );
}

export default Home;