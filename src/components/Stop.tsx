type Props = {
  here?: boolean;
  last?: boolean;
  children: React.ReactNode;
};

function Stop({ here = false, last = false, children }: Props) {
  return (
    <div className="relative pb-8 pl-10">
      {!last && (
        <span aria-hidden className="absolute bottom-0 left-[10px] top-6 w-1 rounded-full bg-route/30" />
      )}
      <span
        aria-hidden
        className={`absolute left-0 top-0.5 h-6 w-6 rounded-full border-4 ${
          here ? "border-ink bg-stop" : "border-route bg-paper"
        }`}
      />
      {children}
    </div>
  );
}

export default Stop;