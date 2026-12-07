import { useEffect, useState } from "react";
import { useParams } from "react-router";
import PassItOn from "../components/PassItOn";

function Journey() {
  const { token } = useParams();
  const [prompt, setPrompt] = useState("");
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [myLink, setMyLink] = useState("");

  const [maxHops, setMaxHops] = useState<number | null>(null);
  const [endsAt, setEndsAt] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);

  const [maxChildren, setMaxChildren] = useState(1);
  const [linkFull, setLinkFull] = useState(false);

  useEffect(() => {
    fetch(`/api/journey?token=${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setPrompt(data.prompt);
          setCount(data.count);
          setMaxHops(data.maxHops);
          setEndsAt(data.endsAt);
          setEnded(data.ended);
          setMaxChildren(data.maxChildren);
          setLinkFull(data.linkFull);
        }
      });
  }, [token]);

  async function submit(skip: boolean) {
    setError("");

    const res = await fetch("/api/contribute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, name, text, skip }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error);
      return;
    }
    setMyLink(window.location.origin + "/j/" + data.token);
    localStorage.setItem(`joined:${token}`, data.token);
    setSkipped(skip);
    setDone(true);
  }

  useEffect(() => {
    const mine = localStorage.getItem(`joined:${token}`);
    if (mine) {
      setMyLink(window.location.origin + "/j/" + mine);
      setDone(true);
    }
  }, [token]);

  if (error && !prompt) return <p>{error}</p>;
  if (!prompt) return <p>Loading...</p>;
  
  if (ended) {
    const mine = localStorage.getItem(`joined:${token}`);
    return (
      <main>
        <h1>{prompt}</h1>
        <p>This journey has ended with {count} {count === 1 ? "contribution" : "contributions"}.</p>
        {mine && <a href={"/r/" + mine}>See the reveal</a>}
      </main>
    );
  }

  if (done) {
    return (
      <main>
        <h1>{skipped ? "Passing it on!" : "Thanks for adding to the journey!"}</h1>
        <p>Here's your own link to pass on:</p>
        <p>You can pass it to {maxChildren === 1 ? "1 person" : `up to ${maxChildren} people`}.</p>
        <PassItOn link={myLink} prompt={prompt} />
        <p>
          <a href={"/r/" + myLink.split("/j/")[1]}>
            See the reveal (unlocks by {new Date(endsAt!).toLocaleString()})
          </a>
        </p>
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

  return (
    <main>
      <h1>{prompt}</h1>
      <p>{count} {count === 1 ? "person has" : "people have"} added to this journey.</p>
      <p>Ends {new Date(endsAt!).toLocaleString()}</p>
      {maxHops && <p>{maxHops - count} spots left</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(false);
        }}
      >
        <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <textarea placeholder="Your contribution" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit">Add to journey</button>
        <button type="button" onClick={() => submit(true)}>
          Skip & pass it on
        </button>
      </form>
      {error && <p>{error}</p>}
    </main>
  );
}

export default Journey;