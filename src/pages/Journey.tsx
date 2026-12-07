import { useEffect, useState } from "react";
import { useParams } from "react-router";

function Journey() {
  const { id } = useParams();
  const [prompt, setPrompt] = useState("");
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetch(`/api/journey?id=${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setPrompt(data.prompt);
          setCount(data.count);
        }
      });
  }, [id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const res = await fetch("/api/contribute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ journeyId: id, name, text }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error);
      return;
    }
    setDone(true);
  }

  if (error && !prompt) return <p>{error}</p>;
  if (!prompt) return <p>Loading...</p>;

  if (done) {
    const link = window.location.href;
    return (
      <main>
        <h1>Thanks for adding to the journey!</h1>
        <p>Now pass it on:</p>
        <p>{link}</p>
        <button onClick={() => navigator.clipboard.writeText(link)}>
          Copy link
        </button>
      </main>
    );
  }

  return (
    <main>
      <h1>{prompt}</h1>
      <p>{count} {count === 1 ? "person has" : "people have"} added to this journey.</p>

      <form onSubmit={handleSubmit}>
        <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <textarea placeholder="Your contribution" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit">Add to journey</button>
      </form>
      {error && <p>{error}</p>}
    </main>
  );
}

export default Journey;