import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Constants from '../../Constants';
import { useAuthContext } from '../../hooks/useAuthContext';
import LoadingPage from '../UtilityComponents/LoadingPage';
import './Home.scss';

const Home = () => {
  const navigate = useNavigate();
  const { user, authLoading } = useAuthContext();

  useEffect(() => {
    if (authLoading || !user?.user) return;
    if (user.currentRole === Constants.Auctioneer) {
      navigate('/auctioneerDashboard', { replace: true });
    } else if (user.currentRole === Constants.Player) {
      navigate('/playerDashboard', { replace: true });
    } else if (user.currentRole === Constants.Viewer) {
      navigate('/viewerAuctionList', { replace: true });
    } else if (user.currentRole === Constants.Fantasy) {
      navigate('/fantasy', { replace: true });
    } else {
      navigate('/fantasy', { replace: true });
    }
  }, [user, authLoading, navigate]);

  if (authLoading || user?.user) {
    return <LoadingPage />;
  }

  return (
    <div className="home-landing">
      <div className="home-landing-card">
        <h1>Fantasy Hammer</h1>
        <p>Executive auction engine for leagues, live floors, and fantasy prediction play.</p>
        <Link to="/login">Sign in</Link>
        <Link to="/register" className="home-landing-secondary">
          Register
        </Link>
      </div>
    </div>
  );
};

export default Home;