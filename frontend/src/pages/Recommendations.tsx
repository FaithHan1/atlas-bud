import React, { useEffect, useState } from 'react';

interface Recommendation {
  place_id: number;
  city: string;
  country: string;
  review_count: number;
  visitor_count: number;
  last_review_date: string;
}

const Recommendations: React.FC = () => {
  const userStr = localStorage.getItem('user');
  const userId = userStr ? JSON.parse(userStr).uuid : null;

  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchRecommendations() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`http://localhost:3000/api/recommendations/${userId}`);
        if (!response.ok) throw new Error('Failed to fetch recommendations');
        const data = await response.json();
        setRecommendations(data);
      } catch (err: any) {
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
};

export default Recommendations;
