type Props = {
  here?: boolean;
  last?: boolean;
  tone?: "normal" | "active" | "dim";
  children: React.ReactNode;
};

function Stop({ here = false, last = false, tone = "normal", children }: Props) {
  const dot = here
    ? "border-ink bg-stop"
    : tone === "active"
    ? "border-route bg-route"
    : "border-route bg-paper";

  return (
    <div className={`relative pb-8 pl-10 ${tone === "dim" ? "opacity-40" : ""}`}>
      {!last && (
        <span
          aria-hidden
          className={`absolute bottom-0 left-[10px] top-6 w-1 rounded-full ${
            tone === "active" ? "bg-route" : "bg-route/30"
          }`}
        />
      )}
      <span aria-hidden className={`absolute left-0 top-0.5 h-6 w-6 rounded-full border-4 ${dot}`} />
      {children}
    </div>
  );
}

export default Stop;