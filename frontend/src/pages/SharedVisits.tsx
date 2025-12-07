import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

interface SharedVisitRow {
  city: string;
  country: string;
  my_visits: number;
  friend_visits: number;
  my_last_visit: string | null;
  friend_last_visit: string | null;
}

interface StoredUser {
  uuid: string;
  username: string;
  email: string;
  bio: string | null;
  isPublic: boolean;
}

export default function SharedVisits() {
  const { friendId } = useParams<{ friendId: string }>();
  const navigate = useNavigate();

  const userString = localStorage.getItem("user");
  const user: StoredUser | null = userString ? JSON.parse(userString) : null;

  const [data, setData] = useState<SharedVisitRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !friendId) return;

    async function fetchShared() {
      try {
        const res = await fetch(
          `http://localhost:3000/api/shared-visits?uid=${user!.uuid}&fid=${friendId}&limit=15`,
        );

        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error("Failed to fetch shared visits:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchShared();
  }, [friendId, user]);

  if (!user) {
    return <p>You must be logged in to view shared trips.</p>;
  }

  if (loading) return <p>Loading...</p>;

  if (data.length === 0)
    return <p>You and this friend have no shared visits yet.</p>;

  const handleViewOnMap = () => {
    const locations = data.map(row => ({
      city: row.city,
      country: row.country
    }));
    navigate('/', { state: { highlightLocations: locations } });
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button onClick={() => navigate('/friends')} style={{ padding: '8px 16px', cursor: 'pointer' }}>
          ← Back to Friends
        </button>
        <button 
          onClick={handleViewOnMap}
          style={{ 
            padding: '8px 16px', 
            cursor: 'pointer',
            backgroundColor: '#1976d2',
            color: 'white',
            border: 'none',
            borderRadius: '4px'
          }}
        >
          View on Map
        </button>
      </div>

      <h2>Shared Visits with Friend</h2>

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
            <th style={{ textAlign: "left", padding: "10px" }}>My Visits</th>
            <th style={{ textAlign: "left", padding: "10px" }}>
              Friend Visits
            </th>
            <th style={{ textAlign: "left", padding: "10px" }}>
              My Last Visit
            </th>
            <th style={{ textAlign: "left", padding: "10px" }}>
              Friend Last Visit
            </th>
          </tr>
        </thead>

        <tbody>
          {data.map((row, index) => (
            <tr key={index} style={{ borderBottom: "1px solid #ddd" }}>
              <td style={{ padding: "10px" }}>{row.city}</td>
              <td style={{ padding: "10px" }}>{row.country}</td>
              <td style={{ padding: "10px" }}>{row.my_visits}</td>
              <td style={{ padding: "10px" }}>{row.friend_visits}</td>
              <td style={{ padding: "10px" }}>
                {row.my_last_visit?.split("T")[0] ?? "—"}
              </td>
              <td style={{ padding: "10px" }}>
                {row.friend_last_visit?.split("T")[0] ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
