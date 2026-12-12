import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { ActivityPulseIcon } from "./Icons";

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-shell">
        <div className="state-card">
          <div className="state-icon pulse">
            <ActivityPulseIcon size={28} />
          </div>
          <h2>Verifying Session...</h2>
          <p>Checking your secure MediPredict AI credentials.</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedRoute;
