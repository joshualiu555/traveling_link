import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth, useClerk } from "@clerk/react";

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

  useEffect(() => {
    if (!isSignedIn) return;
    fetch("/api/my-journeys")
      .then((res) => res.json())
      .then((data) => setJourneys(data.journeys ?? []));
  }, [isSignedIn]);

  if (!isLoaded) return <p>Loading...</p>;

  if (!isSignedIn) {
    return (
      <main>
        <h1>My journeys</h1>
        <p>Sign in to see the journeys you've started or joined.</p>
        <button
          onClick={() =>
            clerk.openSignIn({
              withSignUp: true,
              forceRedirectUrl: "/me",
              signUpForceRedirectUrl: "/me",
            })
          }
        >
          Sign in
        </button>
      </main>
    );
  }

  if (!journeys) return <p>Loading...</p>;

  if (journeys.length === 0) {
    return (
      <main>
        <h1>My journeys</h1>
        <p>You haven't started or joined any journeys yet.</p>
        <Link to="/">Start a journey</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>My journeys</h1>
      <ul>
        {journeys.map((j) => (
          <li key={j.id}>
            <strong>{j.prompt}</strong>
            <p>
              {j.isCreator ? "Started by you" : "Joined"} ·{" "}
              {j.count} {j.count === 1 ? "contribution" : "contributions"}
            </p>

            {j.ended ? (
              <p>
                ✅ Ended · <Link to={`/r/${j.myToken}`}>See the reveal</Link>
              </p>
            ) : (
              <>
                <p>
                  {j.hideUntilEnd ? "🔒" : "🧭"} Still traveling · ends{" "}
                  {new Date(j.endsAt).toLocaleString()}
                </p>
                <p>
                  <Link to={`/j/${j.myToken}`}>Your link to pass on</Link>
                  {!j.hideUntilEnd && (
                    <>
                      {" · "}
                      <Link to={`/r/${j.myToken}`}>See the journey so far</Link>
                    </>
                  )}
                </p>
              </>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default MyJourneys;