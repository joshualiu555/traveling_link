import { Routes, Route } from "react-router";
import { UserButton, useAuth } from "@clerk/react";
import Home from "./pages/Home";
import Journey from "./pages/Journey";
import Reveal from "./pages/Reveal";

function App() {
  const { isSignedIn } = useAuth();

  return (
    <>
      {isSignedIn && (
        <header>
          <UserButton />
        </header>
      )}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/j/:token" element={<Journey />} />
        <Route path="/r/:token" element={<Reveal />} />
      </Routes>
    </>
  );
}

export default App;