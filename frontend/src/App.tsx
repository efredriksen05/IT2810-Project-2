import { Routes, Route, useLocation } from "react-router-dom";
import "./index.css";
import HomePage from "./pages/HomePage";
import Login from "./pages/LoginPage";
import CreateAccount from "./pages/CreateAccountPage";
import ProfilePage from "./pages/ProfilePage";
import ArtworkDetailPage from "./pages/ArtworkDetailPage";
import GalleryPage from "./pages/GalleryPage";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  // No footers for Login and CreateAccount Pages
  const { pathname } = useLocation();
  const showFooter = pathname !== "/login" && pathname !== "/create-account";

  return (
    <div className="flex min-h-dvh flex-col">
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/create-account" element={<CreateAccount />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/galleries/:id"
            element={
              <ProtectedRoute>
                <GalleryPage />
              </ProtectedRoute>
            }
          />
          <Route path="/artworks/:id" element={<ArtworkDetailPage />} />
        </Routes>
      </main>
      {showFooter && <Footer />}
    </div>
  );
}

export default App;
