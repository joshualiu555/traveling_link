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

type View = "route" | "board";

function placeLabel(city: string | null, region: string | null, country: string | null) {
  const countryName = country
    ? new Intl.DisplayNames(["en"], { type: "region" }).of(country) ?? country
    : null;
  return [city, region, countryName].filter(Boolean).join(", ");
}

// A photo you can tap to see full size
function Photo({ url, onZoom, className }: { url: string; onZoom: (url: string) => void; className: string }) {
  return (
    <button type="button" onClick={() => onZoom(url)} className="block w-full" aria-label="View photo full size">
      <img src={url} alt="" className={className} />
    </button>
  );
}

// ---------- Route view ----------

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
      </p>
      {place && <p className={s.note}>{place}</p>}
    </article>
  );
}

function countStops(item: Item, kidsOf: (id: string) => Item[]): number {
  return 1 + kidsOf(item.id).reduce((sum, k) => sum + countStops(k, kidsOf), 0);
}

const MAX_INDENT_DEPTH = 3;

function Route({
  item,
  kidsOf,
  depth = 0,
}: {
  item: Item;
  kidsOf: (id: string) => Item[];
  depth?: number;
}) {
  const kids = kidsOf(item.id);

  return (
    <div>
      <Stop here={item.isMine} last={kids.length === 0}>
        <StopCard item={item} />
      </Stop>

      {kids.length === 1 && <Route item={kids[0]} kidsOf={kidsOf} depth={depth} />}

      {kids.length > 1 && (
        <div className={depth < MAX_INDENT_DEPTH ? "ml-3" : ""}>
          <p className={`-mt-4 mb-4 pl-10 font-semibold ${s.note}`}>
            The link split into {kids.length} paths here
          </p>
          {kids.map((k, i) => (
            <Branch
              key={k.id}
              item={k}
              index={i}
              total={kids.length}
              kidsOf={kidsOf}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Branch({
  item,
  index,
  total,
  kidsOf,
  depth,
}: {
  item: Item;
  index: number;
  total: number;
  kidsOf: (id: string) => Item[];
  depth: number;
}) {
  // Open the first path automatically, and any path that contains your own stop
  const containsMe = (i: Item): boolean => i.isMine || kidsOf(i.id).some(containsMe);
  const [open, setOpen] = useState(index === 0 || containsMe(item));
  const stops = countStops(item, kidsOf);

  return (
    <div className="mb-4 border-l-4 border-route/20 pl-3">
      {open ? (
        <>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`mb-3 text-sm font-semibold ${s.note} hover:text-ink`}
          >
            Path {index + 1} of {total} (hide)
          </button>
          <Route item={item} kidsOf={kidsOf} depth={depth} />
        </>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full rounded-xl bg-white px-4 py-3 text-left font-semibold hover:bg-mist/40"
        >
          Show path {index + 1} of {total}, starting with {item.name}
          <span className={`block font-normal ${s.note}`}>
            {stops} {stops === 1 ? "stop" : "stops"}
          </span>
        </button>
      )}
    </div>
  );
}

// ---------- Board view ----------

function Board({ items, onZoom }: { items: Item[]; onZoom: (url: string) => void }) {
  const answers = items.filter((i) => !i.skipped);

  return (
    <div className="grid grid-cols-2 gap-3">
      {answers.map((item) => {
        const place = placeLabel(item.city, item.region, item.country);
        return (
          <figure
            key={item.id}
            className={`flex flex-col overflow-hidden rounded-2xl bg-white ${
              item.isMine ? "ring-4 ring-stop" : ""
            }`}
          >
            {item.photoUrl ? (
              <Photo
                url={item.photoUrl}
                onZoom={onZoom}
                className="aspect-square w-full bg-paper object-cover"
              />
            ) : (
              <div className="flex aspect-square items-center bg-ink p-4">
                <p className="line-clamp-6 whitespace-pre-line text-base font-semibold leading-snug text-white">
                  {item.text}
                </p>
              </div>
            )}

            <figcaption className="flex flex-1 flex-col px-3 py-3">
              {item.photoUrl && item.text && (
                <p className="line-clamp-2 text-sm">{item.text}</p>
              )}
              <p className="mt-auto pt-1 text-xs font-semibold text-ink/70">{item.name}</p>
              {place && <p className="truncate text-xs text-ink/50">{place}</p>}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

// ---------- Full-screen photo ----------

function Lightbox({ url, onClose }: { url: string; onClose: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-label="Photo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4"
      onClick={onClose}
    >
      <img src={url} alt="" className="max-h-[90vh] max-w-full rounded-xl" />
      <button className="absolute right-4 top-4 rounded-full bg-white px-4 py-2 font-semibold text-ink">
        Close
      </button>
    </div>
  );
}

// ---------- The page ----------

function Reveal() {
  const { token } = useParams();
  const [prompt, setPrompt] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [lockedUntil, setLockedUntil] = useState("");
  const [ended, setEnded] = useState(true);

  const [view, setView] = useState<View>("route");
  const [zoomed, setZoomed] = useState<string | null>(null);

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

  const kidsMap = new Map<string, Item[]>();
  for (const item of items) {
    if (!item.parentId) continue;
    kidsMap.set(item.parentId, [...(kidsMap.get(item.parentId) ?? []), item]);
  }
  const kidsOf = (id: string) => kidsMap.get(id) ?? [];
  const start = items.find((i) => !i.parentId);

  const people = items.filter((i) => !i.skipped).length;
  const paths = items.filter((i) => kidsOf(i.id).length === 0).length;
  const countries = new Set(items.map((i) => i.country).filter(Boolean)).size;
  const summary =
    `Reached ${people} ${people === 1 ? "person" : "people"}` +
    (paths > 1 ? ` across ${paths} paths` : "") +
    (countries > 1 ? `, in ${countries} countries` : "") +
    ".";

  const tabs: { id: View; label: string }[] = [
    { id: "route", label: "Route" },
    { id: "board", label: "Board" },
  ];

  return (
    <Page>
      <header className="mb-6">
        <p className={s.note}>{ended ? "The journey has ended" : "Still traveling, so far:"}</p>
        <h1 className="mt-1 text-4xl font-extrabold leading-none tracking-tight">{prompt}</h1>
        <p className="mt-4 text-xl font-semibold text-route">{summary}</p>
      </header>

      <div role="tablist" className="mb-8 flex gap-2 rounded-full bg-white p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={view === t.id}
            onClick={() => setView(t.id)}
            className={`flex-1 rounded-full px-4 py-2 font-semibold ${
              view === t.id ? "bg-ink text-white" : "text-ink/70 hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {view === "route" && start && <Route item={start} kidsOf={kidsOf} />}
      {view === "board" && <Board items={items} onZoom={setZoomed} />}

      <StartYourOwn big message="Pick a prompt, add the first piece and see how far your link travels." />

      {zoomed && <Lightbox url={zoomed} onClose={() => setZoomed(null)} />}
    </Page>
  );
}

export default Reveal;