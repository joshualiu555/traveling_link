import { Routes, Route } from "react-router";
import Home from "./pages/Home";
import Journey from "./pages/Journey";
import Reveal from "./pages/Reveal";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/j/:token" element={<Journey />} />
      <Route path="/r/:token" element={<Reveal />} />
    </Routes>
  );
}

export default App;