import { Routes, Route } from "react-router";
import Home from "./pages/Home";
import Journey from "./pages/Journey";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/j/:token" element={<Journey />} />
    </Routes>
  );
}

export default App;