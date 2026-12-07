import { useEffect, useState } from "react";
import { useParams } from "react-router";

type Item = {
  id: string;
  name: string;
  text: string | null;
  skipped: boolean;
  from: string | null;
};

function Reveal() {
  const { token } = useParams();
  const [prompt, setPrompt] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/reveal?token=${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setPrompt(data.prompt);
          setItems(data.contributions);
        }
      });
  }, [token]);

  if (error) return <p>{error}</p>;
  if (!prompt) return <p>Loading...</p>;

  return (
    <main>
      <h1>{prompt}</h1>
      <p>{items.length} {items.length === 1 ? "person" : "people"} on this journey</p>

      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <strong>{item.name}</strong>
            {item.from ? ` (from ${item.from})` : " (started it)"}
            {item.skipped ? <p><em>Passed it on</em></p> : <p>{item.text}</p>}
          </li>
        ))}
      </ol>
    </main>
  );
}

export default Reveal;