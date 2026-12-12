import { Routes, Route, Link } from "react-router";
import { UserButton, useAuth } from "@clerk/react";
import Home from "./pages/Home";
import Journey from "./pages/Journey";
import Reveal from "./pages/Reveal";
import MyJourneys from "./pages/MyJourneys";
import Admin from "./pages/Admin";

function App() {
  const { isSignedIn } = useAuth();

  return (
    <>
      {isSignedIn && (
        <header className="mx-auto flex max-w-md items-center justify-between px-5 pt-4">
          <nav className="flex gap-5 text-sm font-semibold">
            <Link to="/" reloadDocument className="hover:text-route">Home</Link>
            <Link to="/me" className="hover:text-route">My journeys</Link>
          </nav>
          <UserButton />
        </header>
      )}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/j/:token" element={<Journey />} />
        <Route path="/r/:token" element={<Reveal />} />
        <Route path="/me" element={<MyJourneys />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </>
  );
}

export default App;