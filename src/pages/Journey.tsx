import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { upload } from "@vercel/blob/client";
import { useAuth, useClerk } from "@clerk/react";
import PassItOn from "../components/PassItOn";
import StartYourOwn from "../components/StartYourOwn";
import LocationField, { type Place } from "../components/LocationField";
import { saveDraft, takeDraft } from "../lib/draft";

const EMPTY_PLACE: Place = { city: "", country: "" };

type JourneyDraft = {
  name: string;
  text: string;
  hadPhoto: boolean;
  place: Place;
};

function Journey() {
  const { token } = useParams();
  const draftKey = `draft:j:${token}`;

  const [prompt, setPrompt] = useState("");
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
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

    if (!name) {
      setError("Add your name first");
      return;
    }
    if (!text && !photo) {
      setError("Add some text or a photo");
      return;
    }

    if (!isLoaded) return;
    if (!isSignedIn) {
      saveDraft(draftKey, { name, text, hadPhoto: !!photo, place });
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

  if (error && !prompt) return <p>{error}</p>;
  if (!prompt) return <p>Loading...</p>;

  if (ended) {
    return (
      <main>
        <h1>{prompt}</h1>
        <p>This journey has ended with {count} {count === 1 ? "contribution" : "contributions"}.</p>
        {myLink && <a href={"/r/" + myLink.split("/j/")[1]}>See the reveal</a>}
        <StartYourOwn message="This one's finished, but you can start your own." />
      </main>
    );
  }

  if (done) {
    return (
      <main>
        <h1>{returning ? "You're already part of this journey!" : "Thanks for adding to the journey!"}</h1>
        <p>Here's your own link to pass on:</p>
        <p>
          You can pass it to{" "}
          {maxChildren === null
            ? "as many people as you like"
            : maxChildren === 1
            ? "1 person"
            : `up to ${maxChildren} people`}
          .
        </p>
        <PassItOn link={myLink} prompt={prompt} />
        <p>
          <a href={"/r/" + myLink.split("/j/")[1]}>
            {hideUntilEnd
              ? `See the reveal (unlocks by ${new Date(endsAt!).toLocaleString()})`
              : "See the journey so far"}
          </a>
        </p>
        <StartYourOwn message="Loving this?" />
      </main>
    );
  }

  if (linkFull) {
    return (
      <main>
        <h1>{prompt}</h1>
        <p>This link has already been passed on to {maxChildren === 1 ? "someone" : `${maxChildren} people`}.</p>
        <p>Ask someone else in the journey to send you theirs!</p>
      </main>
    );
  }

  if (forwarding) {
    return (
      <main>
        <h1>{prompt}</h1>
        <p>Know someone who'd enjoy this? Send them this link. You won't be added to the journey.</p>
        <PassItOn link={window.location.href} prompt={prompt} />
        <button onClick={() => setForwarding(false)}>Actually, I'll add something</button>
        <StartYourOwn message="Not the right prompt for you?" />
      </main>
    );
  }

  return (
    <main>
      <h1>{prompt}</h1>
      <p>{count} {count === 1 ? "person has" : "people have"} added to this journey.</p>
      <p>Ends {new Date(endsAt!).toLocaleString()}</p>
      {maxHops && <p>{maxHops - count} spots left</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <textarea placeholder="Your contribution" value={text} onChange={(e) => setText(e.target.value)} />
        <input
          type="file"
          accept="image/jpeg, image/png, image/webp"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
        />

        <LocationField place={place} onChange={setPlace} />

        {isLoaded && !isSignedIn && (
          <p>You'll sign in with your email when you add your piece, so each person gets one spot. No spam, ever.</p>
        )}
        <button type="submit" disabled={uploading}>
          {uploading ? "Uploading..." : "Add to journey"}
        </button>
      </form>
      {error && <p>{error}</p>}

      <p>
        <button type="button" onClick={() => setForwarding(true)}>
          Not for you? Pass it on without adding →
        </button>
      </p>
    </main>
  );
}

export default Journey;