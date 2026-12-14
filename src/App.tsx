import { Routes, Route, Link } from "react-router";
import { UserButton, useAuth, useClerk } from "@clerk/react";
import Home from "./pages/Home";
import Journey from "./pages/Journey";
import Reveal from "./pages/Reveal";
import MyJourneys from "./pages/MyJourneys";
import Admin from "./pages/Admin";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Footer from "./components/Footer";

function App() {
  const { isSignedIn, isLoaded } = useAuth();
  const clerk = useClerk();

  function signIn() {
    clerk.openSignIn({
      withSignUp: true,
      forceRedirectUrl: window.location.pathname,
      signUpForceRedirectUrl: window.location.pathname,
      appearance: { elements: { footerAction: { display: "none" } } },
    });
  }

  return (
    <>
      <header className="mx-auto flex max-w-md items-center justify-between px-5 pt-4">
        <nav className="flex gap-5 text-sm font-semibold">
          <Link to="/" reloadDocument className="hover:text-route">Home</Link>
          <Link to="/me" className="hover:text-route">My journeys</Link>
        </nav>

        {isLoaded &&
          (isSignedIn ? (
            <UserButton />
          ) : (
            <button
              type="button"
              onClick={signIn}
              className="rounded-full border-2 border-ink px-4 py-1.5 text-sm font-semibold hover:bg-ink hover:text-white"
            >
              Sign in
            </button>
          ))}
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/j/:token" element={<Journey />} />
        <Route path="/r/:token" element={<Reveal />} />
        <Route path="/me" element={<MyJourneys />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
      </Routes>
      <Footer />
    </>
  );
}

export default App;