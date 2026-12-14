import { COFFEE_URL } from "../lib/config";
import * as s from "../lib/styles";

function Support() {
  return (
    <section className="mt-10 rounded-2xl border border-mist bg-white px-6 py-6">
      <p className="font-semibold">The Traveling Link is free and independent.</p>
      <p className={`mt-1 ${s.note}`}>
        If you enjoyed this journey, you can help keep it running.
      </p>
      <a
        href={COFFEE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-4 inline-block !w-auto ${s.secondaryButton}`}
      >
        Buy me a coffee!
      </a>
    </section>
  );
}

export default Support;