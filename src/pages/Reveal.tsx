import { useEffect, useState } from "react";
import { useParams } from "react-router";
import Page from "../components/Page";
import Stop from "../components/Stop";
import StartYourOwn from "../components/StartYourOwn";
import * as s from "../lib/styles";

type Item = {
  id: string;
  parentId: string | null;
  isMine: boolean;
  name: string;
  text: string | null;
  skipped: boolean;
  from: string | null;
  photoUrl: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
};

function placeLabel(city: string | null, region: string | null, country: string | null) {
  const countryName = country
    ? new Intl.DisplayNames(["en"], { type: "region" }).of(country) ?? country
    : null;
  return [city, region, countryName].filter(Boolean).join(", ");
}

// One stop on the route: who, where, and what they added
function StopCard({ item }: { item: Item }) {
  const place = placeLabel(item.city, item.region, item.country);
  return (
    <article>
      <h3 className="text-lg font-extrabold leading-tight">
        {item.name}
        {item.isMine && <span className="ml-2 text-sm font-semibold text-ink/60">(you)</span>}
      </h3>
      <p className={s.note}>
        {item.from ? `Passed on by ${item.from}` : "Started the journey"}
        {place && `, in ${place}`}
      </p>

      {item.skipped ? (
        <p className={`mt-2 italic ${s.note}`}>Passed it on</p>
      ) : (
        <div className="mt-3 space-y-3">
          {item.photoUrl && (
            <img src={item.photoUrl} alt="" className="w-full rounded-2xl border border-mist" />
          )}
          {item.text && <p className="whitespace-pre-line text-lg leading-relaxed">{item.text}</p>}
        </div>
      )}
    </article>
  );
}

// Draws a stop, then everything that came after it.
// It calls itself for each next stop, which is how the whole tree gets drawn.
function Route({ item, kidsOf }: { item: Item; kidsOf: (id: string) => Item[] }) {
  const kids = kidsOf(item.id);

  return (
    <div>
      <Stop here={item.isMine} last={kids.length === 0}>
        <StopCard item={item} />
      </Stop>

      {kids.length === 1 && <Route item={kids[0]} kidsOf={kidsOf} />}

      {kids.length > 1 && (
        <div className="ml-6">
          <p className={`-mt-4 mb-6 pl-10 font-semibold ${s.note}`}>
            The link split into {kids.length} paths here
          </p>
          {kids.map((k) => (
            <Route key={k.id} item={k} kidsOf={kidsOf} />
          ))}
        </div>
      )}
    </div>
  );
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

  if (error) {
    return (
      <Page>
        <p className={s.errorBox}>{error}</p>
      </Page>
    );
  }

  if (!prompt) {
    return (
      <Page>
        <p className={s.note}>Loading the journey…</p>
      </Page>
    );
  }

  if (lockedUntil) {
    return (
      <Page>
        <Stop here last>
          <p className={s.note}>{prompt}</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight">Still traveling</h1>
          <p className="mt-3">
            Everything is revealed when the journey ends, by{" "}
            {new Date(lockedUntil).toLocaleDateString()}. Check back then.
          </p>
        </Stop>
      </Page>
    );
  }

  // Group each stop's next stops by their parent, so the route can be drawn
  const kidsMap = new Map<string, Item[]>();
  for (const item of items) {
    if (!item.parentId) continue;
    kidsMap.set(item.parentId, [...(kidsMap.get(item.parentId) ?? []), item]);
  }
  const kidsOf = (id: string) => kidsMap.get(id) ?? [];
  const start = items.find((i) => !i.parentId);

  // The one-sentence summary
  const people = items.filter((i) => !i.skipped).length;
  const paths = items.filter((i) => kidsOf(i.id).length === 0).length;
  const countries = new Set(items.map((i) => i.country).filter(Boolean)).size;

  const summary =
    `Reached ${people} ${people === 1 ? "person" : "people"}` +
    (paths > 1 ? ` across ${paths} paths` : "") +
    (countries > 1 ? `, in ${countries} countries` : "") +
    ".";

  return (
    <Page>
      <header className="mb-10">
        <p className={s.note}>{ended ? "The journey has ended" : "Still traveling, so far:"}</p>
        <h1 className="mt-1 text-4xl font-extrabold leading-none tracking-tight">{prompt}</h1>
        <p className="mt-4 text-xl font-semibold text-route">{summary}</p>
      </header>

      {start && <Route item={start} kidsOf={kidsOf} />}

      <StartYourOwn big message="Pick a prompt, add the first piece and see how far your link travels." />
    </Page>
  );
}

export default Reveal;