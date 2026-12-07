import { Routes, Route, Link } from "react-router";
import { UserButton, useAuth } from "@clerk/react";
import Home from "./pages/Home";
import Journey from "./pages/Journey";
import Reveal from "./pages/Reveal";
import MyJourneys from "./pages/MyJourneys";

function App() {
  const { isSignedIn } = useAuth();

  return (
    <>
      {isSignedIn && (
        <header>
          <Link to="/">Home</Link> · <Link to="/me">My journeys</Link>
          <UserButton />
        </header>
      )}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/j/:token" element={<Journey />} />
        <Route path="/r/:token" element={<Reveal />} />
        <Route path="/me" element={<MyJourneys />} />
      </Routes>
    </>
  );
}

export default App;