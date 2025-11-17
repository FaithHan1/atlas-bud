import { useEffect, useState } from 'react';

interface Visit {
  visit_id: string;
  place_id: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  visit_date: string;
}

export default function Trips() {
  const [visits, setVisits] = useState<Visit[]>([]);

  useEffect(() => {
    const fetchVisits = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/visits?user_id=<test-uuid>`);
        if (!response.ok) {
          throw new Error('Failed to fetch visits');
        }
        const data = await response.json();
        setVisits(data);
      } catch (error) {
        console.error('Error fetching visits:', error);
      }
    };

    fetchVisits();
  }, []);

  return (
    <>
      <h2>My Trips</h2>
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
      ) : (
        <p>No visits found.</p>
      )}
    </>
  );
}
