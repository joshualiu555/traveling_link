import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth, useClerk } from "@clerk/react";
import Page from "../components/Page";
import Stop from "../components/Stop";
import { useApi } from "../lib/api";
import * as s from "../lib/styles";

type MyJourney = {
  id: string;
  prompt: string;
  myToken: string;
  isCreator: boolean;
  count: number;
  endsAt: string;
  ended: boolean;
  hideUntilEnd: boolean;
};

function MyJourneys() {
  const { isSignedIn, isLoaded } = useAuth();
  const clerk = useClerk();
  const [journeys, setJourneys] = useState<MyJourney[] | null>(null);
  const [error, setError] = useState("");
  const { api } = useApi();

  async function load() {
    const res = await api<{ journeys: MyJourney[] }>("/api/my-journeys");
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError("");
    setJourneys(res.data.journeys ?? []);
  }

  useEffect(() => {
    if (isSignedIn) load();
  }, [isSignedIn]);

  async function endNow(journeyId: string) {
    if (!window.confirm("End this journey now? Nobody else will be able to join.")) return;

    const res = await api("/api/end-journey", { journeyId });
    if (!res.ok) {
      alert(res.error);
      return;
    }
    load();
  }

  if (!isLoaded) {
    return (
      <Page>
        <p className={s.note}>Loading…</p>
      </Page>
    );
  }

  if (!isSignedIn) {
    return (
      <Page>
        <h1 className="text-3xl font-extrabold">My journeys</h1>
        <p className="mt-3">Sign in to see the journeys you've started or joined.</p>
        <button
          className={`mt-6 ${s.primaryButton}`}
          onClick={() =>
            clerk.openSignIn({
              withSignUp: true,
              forceRedirectUrl: "/me",
              signUpForceRedirectUrl: "/me",
              appearance: { elements: { footerAction: { display: "none" } } },
            })
          }
        >
          Sign in
        </button>
      </Page>
    );
  }

  if (error) {
    return (
      <Page>
        <p className={s.errorBox}>{error}</p>
      </Page>
    );
  }

  if (!journeys) {
    return (
      <Page>
        <p className={s.note}>Loading your journeys…</p>
      </Page>
    );
  }

  return (
    <Page>
      <h1 className="mb-8 text-3xl font-extrabold">My journeys</h1>

      {journeys.length === 0 && (
        <div>
          <p>You haven't started or joined a journey yet.</p>
          <Link to="/" className={`mt-6 inline-block ${s.link}`}>
            Start a journey
          </Link>
        </div>
      )}

      {journeys.map((j, i) => (
        <Stop key={j.id} here={!j.ended} last={i === journeys.length - 1}>
          <h2 className="text-lg font-extrabold leading-tight">{j.prompt}</h2>
          <p className={s.note}>
            {j.isCreator ? "You started this" : "You joined this"}, and it has{" "}
            {j.count} {j.count === 1 ? "contribution" : "contributions"}.
          </p>

          {j.ended ? (
            <p className="mt-2">
              <Link to={`/r/${j.myToken}`} className={s.link}>
                See the reveal
              </Link>
            </p>
          ) : (
            <>
              <p className={`mt-1 ${s.note}`}>
                Still traveling until {new Date(j.endsAt).toLocaleDateString()}
                {j.hideUntilEnd ? ". Contributions are hidden until then." : "."}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                <Link to={`/j/${j.myToken}`} className={s.link}>
                  Your link to pass on
                </Link>
                {!j.hideUntilEnd && (
                  <Link to={`/r/${j.myToken}`} className={s.link}>
                    See it so far
                  </Link>
                )}
                {j.isCreator && (
                  <button onClick={() => endNow(j.id)} className="text-sm font-semibold text-red-700 underline underline-offset-4">
                    End now
                  </button>
                )}
              </div>
            </>
          )}
        </Stop>
      ))}
    </Page>
  );
}

export default MyJourneys;