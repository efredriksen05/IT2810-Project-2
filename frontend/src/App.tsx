import { Routes, Route } from "react-router-dom";
import "./index.css";
import HomePage from "./pages/HomePage";
import Login from "./pages/login";
import Artworks from "./pages/Artworks";

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/lol" element={<Artworks />} />
      <Route path="/login" element={<Login />} />
    </Routes>
  );
}

export default App;
