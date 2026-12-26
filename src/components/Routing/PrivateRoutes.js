import { Outlet, Navigate, useLocation } from "react-router-dom";
import { getItem } from "../../utils/localStore";
import { useAuthContext } from "../../hooks/useAuthContext";
import LoadingPage from "../UtilityComponents/LoadingPage";

const PrivateRoutes = () => {
  const location = useLocation();
  const { user, authLoading } = useAuthContext();
  const authToken = getItem("auth_token");
  const loginRedirect = { state: { from: location } };

  if (!authToken) {
    return <Navigate to="/login" state={loginRedirect.state} replace />;
  }
  if (user?.user) {
    if (user.user.mustChangePassword) {
      const path = window.location.pathname;
      if (path !== "/change-password") {
        return <Navigate to="/change-password" replace />;
      }
    }
    return <Outlet />;
  }
  if (authLoading) {
    return <LoadingPage />;
  }
  return <Navigate to="/login" state={loginRedirect.state} replace />;
};

export default PrivateRoutes;