import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { upload } from "@vercel/blob/client";
import { useAuth, useClerk } from "@clerk/react";
import PassItOn from "../components/PassItOn";
import StartYourOwn from "../components/StartYourOwn";
import LocationField, { type Place } from "../components/LocationField";
import Page from "../components/Page";
import Stop from "../components/Stop";
import { saveDraft, takeDraft } from "../lib/draft";
import * as s from "../lib/styles";

const EMPTY_PLACE: Place = { city: "", country: "" };

type JourneyDraft = {
  name: string;
  text: string;
  hadPhoto: boolean;
  place: Place;
  anonymous: boolean;
};

function Journey() {
  const { token } = useParams();
  const draftKey = `draft:j:${token}`;

  const [prompt, setPrompt] = useState("");
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [text, setText] = useState("");
  const [place, setPlace] = useState<Place>(EMPTY_PLACE);
  const [done, setDone] = useState(false);
  const [returning, setReturning] = useState(false);
  const [forwarding, setForwarding] = useState(false);
  const [myLink, setMyLink] = useState("");

  const [maxHops, setMaxHops] = useState<number | null>(null);
  const [endsAt, setEndsAt] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);

  const [maxChildren, setMaxChildren] = useState<number | null>(1);
  const [linkFull, setLinkFull] = useState(false);
  const [hideUntilEnd, setHideUntilEnd] = useState(true);

  const [photo, setPhoto] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { isSignedIn, isLoaded } = useAuth();
  const clerk = useClerk();
  const [pendingSubmit, setPendingSubmit] = useState(false);

  function showMyLink(myToken: string, alreadyIn: boolean) {
    setMyLink(window.location.origin + "/j/" + myToken);
    setReturning(alreadyIn);
    setDone(true);
  }

  // Load the journey (again after signing in, to find out if you're already in)
  useEffect(() => {
    fetch(`/api/journey?token=${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          return;
        }
        setPrompt(data.prompt);
        setCount(data.count);
        setMaxHops(data.maxHops);
        setEndsAt(data.endsAt);
        setEnded(data.ended);
        setMaxChildren(data.maxChildren);
        setLinkFull(data.linkFull);
        setHideUntilEnd(data.hideUntilEnd);
        if (data.myToken) showMyLink(data.myToken, true);
      });
  }, [token, isSignedIn]);

  // If the page reloaded during sign-in (e.g. Google), refill the form
  useEffect(() => {
    const d = takeDraft<JourneyDraft>(draftKey);
    if (!d) return;

    setName(d.name);
    setText(d.text);
    setPlace({ ...EMPTY_PLACE, ...d.place });
    setAnonymous(d.anonymous ?? false);

    if (d.hadPhoto) {
      setError("You're signed in! Please pick your photo again, then tap Add to journey.");
    } else {
      setPendingSubmit(true);
    }
  }, [draftKey]);

  // After signing in, submit automatically
  useEffect(() => {
    if (isSignedIn && pendingSubmit) {
      setPendingSubmit(false);
      sessionStorage.removeItem(draftKey);
      submit();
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

  async function submit() {
    setError("");

    if (!anonymous && !name) {
      setError("Add your name, or post anonymously");
      return;
    }
    if (!text && !photo) {
      setError("Add some text or a photo");
      return;
    }

    if (!isLoaded) return;
    if (!isSignedIn) {
      saveDraft(draftKey, { name, text, hadPhoto: !!photo, place, anonymous });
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
          clientPayload: token,
        });
        photoUrl = blob.url;
      } catch (err) {
        setError((err as Error).message || "Photo upload failed");
        setUploading(false);
        return;
      }
    }

    const res = await fetch("/api/contribute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        name,
        text,
        photoUrl,
        city: place.city,
        country: place.country,
        anonymous,
      }),
    });
    const data = await res.json();
    setUploading(false);

    if (res.status === 409 && data.token) {
      showMyLink(data.token, true);
      return;
    }
    if (!res.ok) {
      setError(data.error);
      return;
    }
    showMyLink(data.token, false);
  }

  // ---------- What the page shows ----------

  if (error && !prompt) {
    return (
      <Page>
        <p className={s.errorBox}>{error}</p>
        <StartYourOwn message="Want to begin a new one?" />
      </Page>
    );
  }

  if (!prompt) {
    return (
      <Page>
        <p className={s.note}>Loading the journey…</p>
      </Page>
    );
  }

  const peopleLine = `${count} ${count === 1 ? "person has" : "people have"} added to this journey`;
  const passLimit =
    maxChildren === null
      ? "as many people as you like"
      : maxChildren === 1
      ? "1 person"
      : `up to ${maxChildren} people`;

  if (ended) {
    return (
      <Page>
        <Stop last>
          <h1 className="text-3xl font-extrabold leading-tight">{prompt}</h1>
          <p className="mt-3">
            This journey has ended with {count} {count === 1 ? "contribution" : "contributions"}.
          </p>
          {myLink && (
            <p className="mt-4">
              <a className={s.link} href={"/r/" + myLink.split("/j/")[1]}>
                See the reveal
              </a>
            </p>
          )}
          <StartYourOwn message="This one has finished, but you can start your own." />
        </Stop>
      </Page>
    );
  }

  if (done) {
    return (
      <Page>
        <Stop>
          <p className={s.note}>{prompt}</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight">
            {returning ? "You're already part of this journey" : "You've added your stop"}
          </h1>
        </Stop>
        <Stop here last>
          <p className="mb-3 font-semibold">
            Here's your own link. You can pass it to {passLimit}.
          </p>
          <PassItOn link={myLink} prompt={prompt} />
          <p className="mt-5">
            <a className={s.link} href={"/r/" + myLink.split("/j/")[1]}>
              {hideUntilEnd
                ? `See the reveal when it opens (by ${new Date(endsAt!).toLocaleDateString()})`
                : "See the journey so far"}
            </a>
          </p>
          <StartYourOwn message="Enjoying this?" />
        </Stop>
      </Page>
    );
  }

  if (linkFull) {
    return (
      <Page>
        <Stop last>
          <h1 className="text-3xl font-extrabold leading-tight">{prompt}</h1>
          <p className="mt-3">
            This link has already been passed on to {maxChildren === 1 ? "someone" : `${maxChildren} people`}.
          </p>
          <p className={`mt-2 ${s.note}`}>Ask someone else in the journey to send you their link.</p>
        </Stop>
      </Page>
    );
  }

  if (forwarding) {
    return (
      <Page>
        <Stop>
          <h1 className="text-3xl font-extrabold leading-tight">{prompt}</h1>
        </Stop>
        <Stop here last>
          <p className="mb-3">
            Know someone who'd enjoy this? Send them this link. You won't be added to the journey.
          </p>
          <PassItOn link={window.location.href} prompt={prompt} />
          <button className={`mt-4 text-sm ${s.link}`} onClick={() => setForwarding(false)}>
            Actually, I'll add something
          </button>
          <StartYourOwn message="Not the right prompt for you?" />
        </Stop>
      </Page>
    );
  }

  return (
    <Page>
      <Stop>
        <p className={s.note}>You've been passed a Traveling Link</p>
        <h1 className="mt-1 text-3xl font-extrabold leading-tight">{prompt}</h1>
        <p className={`mt-3 ${s.note}`}>
          {peopleLine}. Ends {new Date(endsAt!).toLocaleDateString()}.
          {maxHops && ` ${Math.max(maxHops - count, 0)} spots left.`}
        </p>
      </Stop>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Stop>
          <label className={s.label} htmlFor="name">Your name</label>
          <input
            id="name"
            className={`${s.input} disabled:bg-paper disabled:text-ink/40`}
            value={anonymous ? "" : name}
            placeholder={anonymous ? "Posting anonymously" : ""}
            disabled={anonymous}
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

          <label className={`mt-4 ${s.label}`} htmlFor="text">Your piece</label>
          <textarea
            id="text"
            rows={4}
            className={s.input}
            placeholder="Write your answer to the prompt"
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

        <Stop here last>
          {isLoaded && !isSignedIn && (
            <p className={`mb-3 ${s.note}`}>
              You'll sign in with your email when you add your piece, so each person gets one spot. No spam, ever.
            </p>
          )}
          <button type="submit" disabled={uploading} className={s.primaryButton}>
            {uploading ? "Uploading..." : "Add to journey"}
          </button>
          {error && <p className={s.errorBox}>{error}</p>}

          <button
            type="button"
            className={`mt-5 text-sm ${s.link}`}
            onClick={() => setForwarding(true)}
          >
            Not for you? Pass it on without adding
          </button>
        </Stop>
      </form>
    </Page>
  );
}

export default Journey;