import { useState } from "react";

function Home() {
  const [prompt, setPrompt] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); // stop the page from reloading
    setError("");

    const res = await fetch("/api/journeys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, name, text }),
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
        <p>{link}</p>
        <button onClick={() => navigator.clipboard.writeText(link)}>
          Copy link
        </button>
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
        <button type="submit">Start journey</button>
      </form>
      {error && <p>{error}</p>}
    </main>
  );
}

export default Home;