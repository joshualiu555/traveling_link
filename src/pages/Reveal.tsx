import { useEffect, useState } from "react";
import { useParams } from "react-router";
import Page from "../components/Page";
import Stop from "../components/Stop";
import StartYourOwn from "../components/StartYourOwn";
import Support from "../components/Support";
import * as s from "../lib/styles";

type Item = {
  id: string;
  parentId: string | null;
  isMine: boolean;
  name: string;
  text: string | null;
  skipped: boolean;
  hidden: boolean;
  removed: boolean;
  from: string | null;
  photoUrl: string | null;
  city: string | null;
  country: string | null;
  createdAt: string;
};

type View = "route" | "board" | "stats";

function countryName(code: string) {
  return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
}

function placeLabel(city: string | null, country: string | null) {
  return [city, country ? countryName(country) : null].filter(Boolean).join(", ");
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

function StopCard({ item, onSelect }: { item: Item; onSelect: (id: string) => void }) {
  const place = placeLabel(item.city, item.country);
  return (
    <button type="button" onClick={() => onSelect(item.id)} className="block w-full text-left">
      <h3 className="text-lg font-extrabold leading-tight">
        {item.name}
        {item.isMine && <span className="ml-2 text-sm font-semibold text-ink/60">(you)</span>}
      </h3>
      <p className={s.note}>
        {item.from ? `Passed on by ${item.from}` : "Started the journey"}
      </p>
      {place && <p className={s.note}>{place}</p>}
      {item.removed ? (
        <p className={`italic ${s.note}`}>Removed</p>
      ) : (
        item.hidden && <p className={`italic ${s.note}`}>Hidden after reports</p>
      )}
    </button>
  );
}

function countStops(item: Item, kidsOf: (id: string) => Item[]): number {
  return 1 + kidsOf(item.id).reduce((sum, k) => sum + countStops(k, kidsOf), 0);
}

const MAX_INDENT_DEPTH = 3;

// What every level of the route needs to know
type TrackProps = {
  kidsOf: (id: string) => Item[];
  highlight: Set<string>;
  onSelect: (id: string) => void;
};

function Route({ item, depth = 0, ...track }: TrackProps & { item: Item; depth?: number }) {
  const kids = track.kidsOf(item.id);
  const tone =
    track.highlight.size === 0 ? "normal" : track.highlight.has(item.id) ? "active" : "dim";

  return (
    <div>
      <Stop here={item.isMine} last={kids.length === 0} tone={tone}>
        <StopCard item={item} onSelect={track.onSelect} />
      </Stop>

      {kids.length === 1 && <Route item={kids[0]} depth={depth} {...track} />}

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
              depth={depth + 1}
              {...track}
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
  depth,
  ...track
}: TrackProps & { item: Item; index: number; total: number; depth: number }) {
  const contains = (i: Item, test: (x: Item) => boolean): boolean =>
    test(i) || track.kidsOf(i.id).some((k) => contains(k, test));

  // Open the first path automatically, and any path that contains your own stop
  const [open, setOpen] = useState(index === 0 || contains(item, (x) => x.isMine));
  const stops = countStops(item, track.kidsOf);

  // When a highlighted path runs through this branch, open it
  useEffect(() => {
    if (contains(item, (x) => track.highlight.has(x.id))) setOpen(true);
  }, [track.highlight]);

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
          <Route item={item} depth={depth} {...track} />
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

function Board({
  items,
  onZoom,
  onReport,
  iAmCreator,
  onRemove,
}: {
  items: Item[];
  onZoom: (url: string) => void;
  onReport: (item: Item) => void;
  iAmCreator: boolean;
  onRemove: (item: Item) => void;
}) {
  const answers = items.filter((i) => !i.skipped && !i.hidden);

  return (
    <div className="grid grid-cols-2 gap-3">
      {answers.map((item) => {
        const place = placeLabel(item.city, item.country);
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
              <div className="mt-2 flex gap-3">
              {item.isMine ? (
                <button
                  type="button"
                  onClick={() => onRemove(item)}
                  className="text-xs text-ink/40 underline underline-offset-2 hover:text-red-700"
                >
                  Remove mine
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onReport(item)}
                    className="text-xs text-ink/40 underline underline-offset-2 hover:text-red-700"
                  >
                    Report
                  </button>
                  {iAmCreator && (
                    <button
                      type="button"
                      onClick={() => onRemove(item)}
                      className="text-xs text-ink/40 underline underline-offset-2 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </>
              )}
            </div>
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

// ---------- Stats view ----------

function formatDuration(ms: number) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  const days = Math.round(hours / 24);
  return `${days} days`;
}

function Stats({
  items,
  kidsOf,
  start,
}: {
  items: Item[];
  kidsOf: (id: string) => Item[];
  start: Item;
}) {
  const people = items.filter((i) => !i.skipped);
  const paths = items.filter((i) => kidsOf(i.id).length === 0).length;

  // Longest chain: count stops along the deepest path
  const longest = (item: Item): number =>
    1 + Math.max(0, ...kidsOf(item.id).map(longest));
  const longestChain = longest(start);

  // Biggest split: the person whose link went to the most people
  const biggest = items.reduce(
    (best, i) => (kidsOf(i.id).length > kidsOf(best.id).length ? i : best),
    start
  );
  const biggestCount = kidsOf(biggest.id).length;

  // Places
  const countryCodes = [...new Set(items.map((i) => i.country).filter(Boolean))] as string[];
  const cities = new Set(
    items.filter((i) => i.city).map((i) => `${i.city}|${i.country ?? ""}`.toLowerCase())
  ).size;

  // Timing
  const times = items.map((i) => new Date(i.createdAt).getTime()).sort((a, b) => a - b);
  const totalTime = times[times.length - 1] - times[0];

  const byId = new Map(items.map((i) => [i.id, i]));
  let fastest: { from: Item; to: Item; ms: number } | null = null;
  for (const i of items) {
    if (!i.parentId) continue;
    const parent = byId.get(i.parentId);
    if (!parent) continue;
    const ms = new Date(i.createdAt).getTime() - new Date(parent.createdAt).getTime();
    if (!fastest || ms < fastest.ms) fastest = { from: parent, to: i, ms };
  }

  const photos = people.filter((i) => i.photoUrl).length;

  const rows: { label: string; value: string; detail?: string }[] = [
    { label: "People who added to it", value: String(people.length) },
    { label: "Separate paths", value: String(paths) },
    { label: "Longest chain", value: `${longestChain} ${longestChain === 1 ? "stop" : "stops"}` },
  ];

  if (biggestCount > 1) {
    rows.push({
      label: "Biggest split",
      value: `${biggestCount} people`,
      detail: `${biggest.name} passed it to ${biggestCount} people`,
    });
  }

  if (countryCodes.length > 0) {
    rows.push({
      label: "Countries",
      value: String(countryCodes.length),
      detail: countryCodes.map(countryName).sort().join(", "),
    });
  }
  if (cities > 0) {
    rows.push({ label: "Cities", value: String(cities) });
  }

  if (items.length > 1) {
    rows.push({ label: "Time from first to last stop", value: formatDuration(totalTime) });
  }
  if (fastest) {
    rows.push({
      label: "Fastest pass-along",
      value: formatDuration(fastest.ms),
      detail: `${fastest.from.name} to ${fastest.to.name}`,
    });
  }

  rows.push({ label: "Photos shared", value: String(photos) });

  return (
    <dl className="divide-y divide-mist rounded-2xl bg-white">
      {rows.map((r) => (
        <div key={r.label} className="flex items-baseline justify-between gap-4 px-5 py-4">
          <dt>
            <span className="font-semibold">{r.label}</span>
            {r.detail && <span className={`block ${s.note}`}>{r.detail}</span>}
          </dt>
          <dd className="shrink-0 text-right text-xl font-extrabold text-route">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------- Report dialog ----------

const REASONS = [
  { id: "inappropriate", label: "Inappropriate or offensive" },
  { id: "harassment", label: "Harassment or bullying" },
  { id: "spam", label: "Spam" },
  { id: "copyright", label: "Uses someone else's work" },
  { id: "illegal", label: "Illegal or dangerous" },
];

function ReportDialog({ item, onClose }: { item: Item; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  async function send() {
    if (!reason) {
      setError("Choose a reason");
      return;
    }
    setStatus("sending");
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contributionId: item.id, reason }),
    });
    const data = await res.json().catch(() => ({ error: "Something went wrong. Please try again." }));
    if (!res.ok) {
      setStatus("idle");
      setError(data.error === "signin" ? "Sign in to report a contribution" : data.error);
      return;
    }
    setStatus("done");
  }

  return (
    <div role="dialog" aria-label="Report" className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-2xl bg-white p-6">
        {status === "done" ? (
          <>
            <h2 className="text-xl font-extrabold">Thanks for reporting</h2>
            <p className={`mt-2 ${s.note}`}>
              Contributions reported by several people are hidden automatically, and every report is reviewed.
            </p>
            <button className={`mt-5 ${s.primaryButton}`} onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            <h2 className="text-xl font-extrabold">Report {item.name}'s contribution</h2>
            <p className={`mt-1 ${s.note}`}>What's wrong with it?</p>
            <div className="mt-4 space-y-2">
              {REASONS.map((r) => (
                <label key={r.id} className="flex items-center gap-3 rounded-xl border border-mist px-4 py-3">
                  <input
                    type="radio"
                    name="reason"
                    className="h-4 w-4 accent-route"
                    checked={reason === r.id}
                    onChange={() => {
                      setReason(r.id);
                      setError("");
                    }}
                  />
                  {r.label}
                </label>
              ))}
            </div>
            {reason === "illegal" && (
              <p className={`mt-3 ${s.note}`}>
                If someone is in danger, contact local emergency services as well.
              </p>
            )}
            {error && <p className={s.errorBox}>{error}</p>}
            <div className="mt-5 flex gap-3">
              <button className={s.secondaryButton} onClick={onClose}>Cancel</button>
              <button className={s.primaryButton} onClick={send} disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Send report"}
              </button>
            </div>
          </>
        )}
      </div>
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
  const [iAmCreator, setIAmCreator] = useState(false);

  const [view, setView] = useState<View>("route");
  const [zoomed, setZoomed] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [reporting, setReporting] = useState<Item | null>(null);

  function load() {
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
          setIAmCreator(data.iAmCreator);
        }
      })
      .catch(() => setError("Couldn't load this journey. Please try again."));
  }

  useEffect(() => {
    load();
  }, [token]);

  async function removeItem(item: Item) {
    const message = item.isMine
      ? "Remove your contribution? Your text and photo will be deleted for good. You'll still be part of the journey."
      : `Remove ${item.name}'s contribution? Their text and photo will be deleted for good.`;
    if (!window.confirm(message)) return;
    const res = await fetch("/api/remove-contribution", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contributionId: item.id }),
    });
    const data = await res.json().catch(() => ({ error: "Something went wrong. Please try again." }));
    if (!res.ok) {
      alert(data.error === "signin" ? "Sign in to remove contributions" : data.error);
      return;
    }
    load();
  }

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

  // Who came after whom
  const kidsMap = new Map<string, Item[]>();
  for (const item of items) {
    if (!item.parentId) continue;
    kidsMap.set(item.parentId, [...(kidsMap.get(item.parentId) ?? []), item]);
  }
  const kidsOf = (id: string) => kidsMap.get(id) ?? [];
  const start = items.find((i) => !i.parentId);

  // Path tracker: walk up from the selected stop to the start
  const byId = new Map(items.map((i) => [i.id, i]));
  const path: Item[] = [];
  let cursor = selected ? byId.get(selected) : undefined;
  while (cursor) {
    path.unshift(cursor);
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
  }
  const highlight = new Set(path.map((i) => i.id));
  const mine = items.find((i) => i.isMine);

  // Tapping the selected stop again clears it
  const onSelect = (id: string) => setSelected((cur) => (cur === id ? null : id));

  // Summary sentence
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
    { id: "stats", label: "Stats" },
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

      {view === "route" && start && (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            {path.length > 0 ? (
              <div className="w-full rounded-2xl bg-white px-4 py-3">
                <p className={s.note}>Path to {path[path.length - 1].name}</p>
                <p className="font-semibold">{path.map((i) => i.name).join(" → ")}</p>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className={`mt-1 text-sm ${s.link}`}
                >
                  Clear
                </button>
              </div>
            ) : (
              <p className={s.note}>Tap anyone to see the path the link took to reach them.</p>
            )}
            {mine && path[path.length - 1]?.id !== mine.id && (
              <button
                type="button"
                onClick={() => setSelected(mine.id)}
                className={`text-sm ${s.link}`}
              >
                Show my path
              </button>
            )}
          </div>
          <Route item={start} kidsOf={kidsOf} highlight={highlight} onSelect={onSelect} />
        </>
      )}
      {view === "board" && (
        <Board
          items={items}
          onZoom={setZoomed}
          onReport={setReporting}
          iAmCreator={iAmCreator}
          onRemove={removeItem}
        />
      )}
      {view === "stats" && start && <Stats items={items} kidsOf={kidsOf} start={start} />}

      <StartYourOwn big message="Pick a prompt, add the first piece and see how far your link travels." />
      <Support />

      {zoomed && <Lightbox url={zoomed} onClose={() => setZoomed(null)} />}
      {reporting && <ReportDialog item={reporting} onClose={() => setReporting(null)} />}
    </Page>
  );
}

export default Reveal;