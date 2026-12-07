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
    setSkipped(skip);
    setDone(true);
  }

  if (error && !prompt) return <p>{error}</p>;
  if (!prompt) return <p>Loading...</p>;
  if (ended) {
    return (
      <main>
        <h1>{prompt}</h1>
        <p>This journey has ended. It reached {count} {count === 1 ? "person" : "people"}.</p>
      </main>
    );
  }

  if (done) {
    return (
      <main>
        <h1>{skipped ? "Passing it on!" : "Thanks for adding to the journey!"}</h1>
        <p>Here's your own link to pass on:</p>
        <PassItOn link={myLink} prompt={prompt} />
        <p>
          <a href={"/r/" + myLink.split("/j/")[1]}>See the journey so far</a>
        </p>
      </main>
    );
  }

  return (
    <main>
      <h1>{prompt}</h1>
      <p>{count} {count === 1 ? "person has" : "people have"} been part of this journey.</p>
      {maxHops && <p>{maxHops - count} spots left</p>}
      {endsAt && <p>Ends {new Date(endsAt).toLocaleString()}</p>}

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