import { Routes, Route, useLocation } from "react-router-dom";
import "./index.css";
import ArtCataloguePage from "./pages/ArtCataloguePage";
import Login from "./pages/LoginPage";
import CreateAccount from "./pages/CreateAccountPage";
import ProfilePage from "./pages/ProfilePage";
import ArtworkDetailPage from "./pages/ArtworkDetailPage";
import GalleryPage from "./pages/GalleryPage";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import { useThemeStore } from "./store/themeStore";

function App() {
  const isDarkMode = useThemeStore((state) => state.isDarkMode);
  // No footers for Login and CreateAccount Pages
  const { pathname } = useLocation();
  const showFooter = pathname !== "/login" && pathname !== "/create-account";

  return (
    <div
      id="app-shell"
      className={`flex min-h-dvh flex-col transition-colors duration-300 ${isDarkMode ? "dark bg-[#171615] text-[#f3f0ea] scheme-dark" : "bg-white text-[#292624] scheme-light"}`}
    >
      <main>
        <Routes>
          <Route path="/" element={<ArtCataloguePage />} />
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
