import { Outlet, Navigate } from "react-router-dom";
import { getItem } from "../../utils/localStore";
import { useAuthContext } from "../../hooks/useAuthContext";
import LoadingPage from "../UtilityComponents/LoadingPage";

const PrivateRoutes = () => {
  const { user, authLoading } = useAuthContext();
  const authToken = getItem("auth_token");

  if (!authToken) {
    return <Navigate to="/login" replace />;
  }
  if (user?.user) {
    return <Outlet />;
  }
  if (authLoading) {
    return <LoadingPage />;
  }
  return <Navigate to="/login" replace />;
};

export default PrivateRoutes;