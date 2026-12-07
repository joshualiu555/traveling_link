import { useEffect, useState } from "react";
import { useParams } from "react-router";
import StartYourOwn from "../components/StartYourOwn";

type Item = {
  id: string;
  name: string;
  text: string | null;
  skipped: boolean;
  from: string | null;
  photoUrl: string | null;
  city: string | null;
  country: string | null;
};

function placeLabel(city: string | null, country: string | null) {
  const countryName = country
    ? new Intl.DisplayNames(["en"], { type: "region" }).of(country) ?? country
    : null;
  return [city, countryName].filter(Boolean).join(", ");
}

function Reveal() {
  const { token } = useParams();
  const [prompt, setPrompt] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [lockedUntil, setLockedUntil] = useState("");
  const [ended, setEnded] = useState(true);

  useEffect(() => {
    fetch(`/api/reveal?token=${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error === "locked") {
          setPrompt(data.prompt);
          setLockedUntil(data.endsAt);
        } else if (data.error) {
          setError(data.error);
        } else {
          setPrompt(data.prompt);
          setItems(data.contributions);
          setEnded(data.ended);
        }
      });
  }, [token]);

  if (error) return <p>{error}</p>;
  if (!prompt) return <p>Loading...</p>;

  if (lockedUntil) {
    return (
      <main>
        <h1>{prompt}</h1>
        {!ended && <p>🧭 Still traveling. Here's what's been added so far.</p>}
        <p>🔒 This journey is still traveling.</p>
        <p>Everything will be revealed when it ends, by {new Date(lockedUntil).toLocaleString()}.</p>
      </main>
    );
  }

  return (
    <main>
      <h1>{prompt}</h1>
      <p>
        Reached {items.length} {items.length === 1 ? "person" : "people"},{" "}
        {items.filter((i) => !i.skipped).length} contributions
      </p>

      <ol>
        {items.map((item) => (
        <li key={item.id}>
          <strong>{item.name}</strong>
          {item.from ? ` (from ${item.from})` : " (started it)"}

          {(item.city || item.country) && (
            <p className="text-sm text-ink/60">
              {placeLabel(item.city, item.country)}
            </p>
          )}

          {item.skipped ? (
            <p><em>Passed it on</em></p>
          ) : (
            <>
              {item.photoUrl && <img src={item.photoUrl} alt="" style={{ maxWidth: "100%" }} />}
              {item.text && <p>{item.text}</p>}
            </>
          )}
        </li>
        ))}
      </ol>
      <StartYourOwn
        big
        message="Pick a prompt, add the first piece and see how far your link travels."
      />
    </main>
  );
}

export default Reveal;