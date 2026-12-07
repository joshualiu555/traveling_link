import { useEffect, useState } from "react";
import { useParams } from "react-router";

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

  useEffect(() => {
    fetch(`/api/journey?token=${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setPrompt(data.prompt);
          setCount(data.count);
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

  if (done) {
    return (
      <main>
        <h1>{skipped ? "Passing it on!" : "Thanks for adding to the journey!"}</h1>
        <p>Here's your own link to pass on:</p>
        <p>{myLink}</p>
        <button onClick={() => navigator.clipboard.writeText(myLink)}>
          Copy link
        </button>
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