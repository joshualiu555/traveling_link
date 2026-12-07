import { useState } from "react";
import PassItOn from "../components/PassItOn";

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); // stop the page from reloading
    setError("");

    const res = await fetch("/api/journeys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        name,
        text,
        maxHops,
        endsAt: new Date(endsAt).toISOString(),
      }),
    });
    const data = await res.json();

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
            Your reveal page (unlocks when the journey ends)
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
        <label>
          Ends at
          <input type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </label>
        <label>
          End early after this many contributions (optional).
          <input type="number" min="2" value={maxHops} onChange={(e) => setMaxHops(e.target.value)} />
        </label>
        <button type="submit">Start journey</button>
      </form>
      {error && <p>{error}</p>}
    </main>
  );
}

export default Home;