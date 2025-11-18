import { useEffect, useState } from 'react';

interface Visit {
  visit_id: string;
  place_id: string;
  city: string;
  country: string;
  lat: string;      // backend sends these as strings
  lng: string;
  visit_date: string;
}

export default function Trips() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [userId, setUserId] = useState(
    ''
  );

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  const loadVisits = async () => {
    if (!userId.trim()) {
      setVisits([]);
      setError(null);
      return;
    }

    try {
      setError(null);
      console.log('VITE_API_URL =', import.meta.env.VITE_API_URL);
      const url = `${API_URL}/api/visits?user_id=${userId}`;
      console.log('Fetching from', url);

      const response = await fetch(url);
      console.log('Response status', response.status);

      if (!response.ok) {
        throw new Error(`Failed to fetch visits, status ${response.status}`);
      }

      const data = await response.json();
      console.log('Visits returned:', data);
      setVisits(data);
    } catch (err: any) {
      console.error('Error fetching visits:', err);
      setError(err.message || 'Unknown error');
      setVisits([]);
    }
  };

  // useEffect(() => {
  //   loadVisits();
  // }, []);

  return (
    <>
      <h2>My Trips</h2>

      <div style={{ marginBottom: '1rem' }}>
        <label>
          User ID:&nbsp;
          <input
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            style={{ width: '450px', maxWidth: '100%' }}
          />
        </label>
        <button style={{ marginLeft: '0.5rem' }} onClick={loadVisits}>
          Load Trips
        </button>
      </div>

      {error && <p style={{ color: 'red' }}>Error: {error}</p>}

      {visits.length > 0 ? (
        <table className="table">
          <thead>
            <tr>
              <th>City</th>
              <th>Country</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visits.map((visit) => (
              <tr key={visit.visit_id}>
                <td>{visit.city}</td>
                <td>{visit.country}</td>
                <td>{new Date(visit.visit_date).toLocaleDateString()}</td>
                <td>
                  <button>EDIT</button>
                  <button>DELETE</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : !error ? (
        <p>No visits found.</p>
      ) : null}
    </>
  );
}
