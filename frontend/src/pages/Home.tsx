import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import WorldMap from "../components/WorldMap";
import "./Home.css";

export default function Home() {
  const [user, setUser] = useState<{ uuid: string; username: string } | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const highlightLocations = location.state?.highlightLocations || null;

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/login');
      return;
    }
    setUser(JSON.parse(userStr));
  }, [navigate]);

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <div className="home-background">
      <div className="home-content">
        <h1 style={{ marginBottom: '20px', color: '#1976d2' }}>
          Welcome back, {user.username}! 🌍
        </h1>
        
        <div style={{ marginBottom: '16px' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>
            {highlightLocations ? 'Highlighted Locations' : 'Your Travel Map'}
          </h2>
          <p style={{ color: '#666', fontSize: '0.95rem' }}>
            {highlightLocations 
              ? 'Showing locations from your selection. Markers show where you\'ve been.'
              : 'Explore the places you\'ve visited. Click on any marker to see your visit details.'}
          </p>
        </div>

        <WorldMap userId={user.uuid} highlightLocations={highlightLocations} />

        <div style={{ 
          marginTop: '20px', 
          padding: '16px', 
          background: '#f5f5f5', 
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <p style={{ margin: 0, color: '#666' }}>
            Want to add more destinations? Head to the <a href="/trips" style={{ color: '#1976d2', textDecoration: 'underline' }}>Trips page</a>!
          </p>
        </div>
      </div>
    </div>
  );
}
