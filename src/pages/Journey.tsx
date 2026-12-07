import { useEffect, useState } from "react";
import { useParams } from "react-router";

function Journey() {
  const { id } = useParams();
  const [prompt, setPrompt] = useState("");
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");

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

  if (error) return <p>{error}</p>;
  if (!prompt) return <p>Loading...</p>;

  return (
    <main>
      <h1>{prompt}</h1>
      <p>{count} {count === 1 ? "person has" : "people have"} added to this journey.</p>
    </main>
  );
}

export default Journey;