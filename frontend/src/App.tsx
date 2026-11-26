import { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import "./index.css";
import Footer from "./components/common/Footer";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import NotFound from "./components/common/NotFound";
import { useThemeStore } from "./store/themeStore";
import { useScrollToTopOnNavigate } from "./hooks/common/useScrollToTopOnNavigate";
// The catalogue is the start page, so it is part of the main bundle instead of
// being fetched in a second request. The other pages load when opened.
import ArtCataloguePage from "./pages/ArtCataloguePage";

const Login = lazy(() => import("./pages/LoginPage"));
const CreateAccount = lazy(() => import("./pages/CreateAccountPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const ArtworkDetailPage = lazy(() => import("./pages/ArtworkDetailPage"));
const GalleryPage = lazy(() => import("./pages/GalleryPage"));

function App() {
  const isDarkMode = useThemeStore((state) => state.isDarkMode);
  useScrollToTopOnNavigate();
  // No footers for Login and CreateAccount Pages
  const { pathname } = useLocation();
  const showFooter = pathname !== "/login" && pathname !== "/create-account";

  return (
    <div
      id="app-shell"
      className={`flex min-h-dvh flex-col transition-colors duration-300 ${isDarkMode ? "dark bg-canvas-dark text-foreground-dark scheme-dark" : "bg-white text-foreground-light scheme-light"}`}
    >
      <main>
        <Suspense
          fallback={
            <p role="status" className="p-6 text-center">
              Loading page...
            </p>
          }
        >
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
            <Route
              path="*"
              element={
                <NotFound
                  title="Page not found"
                  message="There is no page at this address. Check the link, or go back to the catalogue."
                />
              }
            />
          </Routes>
        </Suspense>
      </main>
      {showFooter && <Footer />}
    </div>
  );
}

export default App;
