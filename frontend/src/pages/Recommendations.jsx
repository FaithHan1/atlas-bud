import React, { useEffect, useState, useContext } from 'react';
// If you use a context for auth, import it here. Example:
// import { AuthContext } from '../context/AuthContext';

function Recommendations() {
  // Replace with your actual user context or prop
  // const { user } = useContext(AuthContext);
  // const userId = user?.uuid;
  // Use the same pattern as other pages to get userId
  const userStr = localStorage.getItem('user');
  const userId = userStr ? JSON.parse(userStr).uuid : null;

  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchRecommendations() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`http://localhost:3000/api/recommendations/${userId}`);
        if (!response.ok) throw new Error('Failed to fetch recommendations');
        const data = await response.json();
        setRecommendations(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (userId) fetchRecommendations();
  }, [userId]);

  if (!userId) return <div>Please log in to see recommendations.</div>;
  if (loading) return <div>Loading recommendations...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!recommendations.length) return <div>No recommendations found.</div>;

  return (
    <div>
      <h2>Recommended Destinations</h2>
      <ul>
        {recommendations.map((place) => (
          <li key={place.place_id}>
            <strong>{place.city}, {place.country}</strong><br />
            Reviews: {place.review_count} | Visitors: {place.visitor_count} | Last Review: {place.last_review_date}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Recommendations;
