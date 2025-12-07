import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

interface Recommendation {
  city: string;
  country: string;
  friend_visit_date: string;
}

export default function FriendRecommendations() {
  const { friendId } = useParams();
  const navigate = useNavigate();
  const API_URL = "http://localhost:3000";

  const [results, setResults] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    const userStr = localStorage.getItem("user");
    if (!userStr) return navigate("/login");

    const user = JSON.parse(userStr);

    try {
      const response = await fetch(
        `${API_URL}/api/transactions/friend-recommendations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uid: user.uuid, fid: friendId }),
        },
      );

      const data = await response.json();
      setResults(data);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching recommendations:", err);
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button onClick={() => navigate('/friends')} style={{ padding: '8px 16px', cursor: 'pointer' }}>
          ← Back to Friends
        </button>
      </div>

      <h2>Friend Recommendations</h2>
      <p style={{ color: "#555" }}>
        Places your friend has visited that you haven't yet!
      </p>

      {loading ? (
        <div>Loading...</div>
      ) : results.length === 0 ? (
        <p>
          No recommendations yet — your friend has not visited any unique
          locations.
        </p>
      ) : (
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: "20px",
          }}
        >
          <thead>
            <tr style={{ borderBottom: "2px solid #333" }}>
              <th style={{ textAlign: "left", padding: "10px" }}>City</th>
              <th style={{ textAlign: "left", padding: "10px" }}>Country</th>
              <th style={{ textAlign: "left", padding: "10px" }}>
                Friend's Visit Date
              </th>
            </tr>
          </thead>
          <tbody>
            {results.map((rec, index) => (
              <tr key={index} style={{ borderBottom: "1px solid #ddd" }}>
                <td style={{ padding: "10px" }}>{rec.city}</td>
                <td style={{ padding: "10px" }}>{rec.country}</td>
                <td style={{ padding: "10px" }}>
                  {new Date(rec.friend_visit_date).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
