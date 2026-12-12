import { lazy, Suspense } from "react";
import "./App.css";
import { Routes, Route, Link, useLocation } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import LocationPromptModal from "./components/LocationPromptModal";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import History from "./pages/History";

const Assistant = lazy(() => import("./pages/Assistant"));
const Hospitals = lazy(() => import("./pages/Hospitals"));

function NotFoundPage() {
  return (
    <div className="page-shell">
      <div className="state-card">
        <span className="eyebrow">404 — PAGE NOT FOUND</span>
        <h1>We couldn&apos;t find that page</h1>
        <p>
          The route you requested does not exist or may have moved. Return to
          the MediPredict AI home page to continue.
        </p>
        <div className="state-actions">
          <Link to="/" className="primary-btn">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

function App() {
  const location = useLocation();

  return (
    <div className="app-shell">
      <Navbar />
      <LocationPromptModal />

      <main className="main-content">
        <div key={location.pathname} className="route-stage">
          <Suspense
            fallback={
              <div className="page-shell">
                <div className="state-card">
                  <h2>Loading View...</h2>
                  <p>Preparing MediPredict AI workspace.</p>
                </div>
              </div>
            }
          >
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/predict"
                element={
                  <ProtectedRoute>
                    <Predict />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <History />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/assistant"
                element={
                  <ProtectedRoute>
                    <Assistant />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/hospitals"
                element={
                  <ProtectedRoute>
                    <Hospitals />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default App;
