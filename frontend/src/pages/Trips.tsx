import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface Visit {
  visit_id: number;
  place_id: number;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  visit_date: string;
  notes: string | null;
  photo_url: string | null;
  short_description: string | null;
  budget_level: string | null;
}

interface Place {
  place_id: number;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  short_description: string | null;
}


export default function Trips() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
  
  // Form fields
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [visitDate, setVisitDate] = useState('');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  
  const navigate = useNavigate();
  const API_URL = 'http://localhost:3000';

  useEffect(() => {
    loadVisits();
  }, []);

  const loadVisits = async () => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/login');
      return;
    }

    const user = JSON.parse(userStr);
    
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/visits/${user.uuid}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch visits');
      }

      const data = await response.json();
      setVisits(data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load visits');
      setLoading(false);
    }
  };

  const searchPlaces = async () => {
    if (!searchQuery.trim()) return;

    try {
      const response = await fetch(`${API_URL}/api/places/search?query=${encodeURIComponent(searchQuery)}`);
      
      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      setSearchResults(data);
    } catch (err) {
      setError('Failed to search places');
    }
  };

  const handleAddVisit = async () => {
    if (!selectedPlace || !visitDate) {
      setError('Please select a place and date');
      return;
    }

    const userStr = localStorage.getItem('user');
    if (!userStr) return;
    const user = JSON.parse(userStr);

    try {
      const response = await fetch(`${API_URL}/api/visits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.uuid,
          placeId: selectedPlace.place_id,
          visitDate,
          notes: notes || null,
          photoUrl: photoUrl || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create visit');
      }

      // Reset form
      setShowAddForm(false);
      setSelectedPlace(null);
      setVisitDate('');
      setNotes('');
      setPhotoUrl('');
      setSearchQuery('');
      setSearchResults([]);
      
      // Reload visits
      loadVisits();
    } catch (err) {
      setError('Failed to add visit');
    }
  };

  const handleUpdateVisit = async () => {
    if (!editingVisit || !visitDate) {
      setError('Date is required');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/visits/${editingVisit.visit_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitDate,
          notes: notes || null,
          photoUrl: photoUrl || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update visit');
      }

      // Reset edit state
      setEditingVisit(null);
      setVisitDate('');
      setNotes('');
      setPhotoUrl('');
      
      // Reload visits
      loadVisits();
    } catch (err) {
      setError('Failed to update visit');
    }
  };

  const handleDeleteVisit = async (visitId: number) => {
    if (!confirm('Are you sure you want to delete this visit?')) return;

    try {
      const response = await fetch(`${API_URL}/api/visits/${visitId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete visit');
      }

      loadVisits();
    } catch (err) {
      setError('Failed to delete visit');
    }
  };

  const startEdit = (visit: Visit) => {
    setEditingVisit(visit);
    setVisitDate(visit.visit_date.split('T')[0]);
    setNotes(visit.notes || '');
    setPhotoUrl(visit.photo_url || '');
  };

  const cancelEdit = () => {
    setEditingVisit(null);
    setVisitDate('');
    setNotes('');
    setPhotoUrl('');
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h2>My Trips</h2>

      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}

      {!showAddForm && !editingVisit && (
        <button onClick={() => setShowAddForm(true)} style={{ marginBottom: '20px' }}>
          + Add New Visit
        </button>
      )}

      {/* Add Visit Form */}
      {showAddForm && (
        <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '5px' }}>
          <h3>Add New Visit</h3>
          
          <div style={{ marginBottom: '15px' }}>
            <label>Search Place:</label>
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter city or country"
            />
            <button onClick={searchPlaces} style={{ marginLeft: '10px' }}>Search</button>
          </div>

          {searchResults.length > 0 && (
            <div style={{ marginBottom: '15px', maxHeight: '200px', overflowY: 'auto', border: '1px solid #eee', padding: '10px' }}>
              {searchResults.map((place) => (
                <div 
                  key={place.place_id} 
                  onClick={() => {
                    setSelectedPlace(place);
                    setSearchResults([]);
                  }}
                  style={{ padding: '5px', cursor: 'pointer', borderBottom: '1px solid #eee' }}
                >
                  {place.city}, {place.country}
                </div>
              ))}
            </div>
          )}

          {selectedPlace && (
            <div style={{ marginBottom: '15px', padding: '10px', background: '#f0f0f0', borderRadius: '5px' }}>
              Selected: <strong>{selectedPlace.city}, {selectedPlace.country}</strong>
            </div>
          )}

          <div style={{ marginBottom: '15px' }}>
            <label>Visit Date:</label>
            <input 
              type="date" 
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Notes:</label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes about your visit"
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Photo URL:</label>
            <input 
              type="text" 
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="Optional photo URL"
            />
          </div>

          <button onClick={handleAddVisit}>Save Visit</button>
          <button onClick={() => {
            setShowAddForm(false);
            setSelectedPlace(null);
            setSearchQuery('');
            setSearchResults([]);
          }} style={{ marginLeft: '10px' }}>Cancel</button>
        </div>
      )}

      {/* Edit Visit Form */}
      {editingVisit && (
        <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '5px', background: '#fffacd' }}>
          <h3>Edit Visit: {editingVisit.city}, {editingVisit.country}</h3>

          <div style={{ marginBottom: '15px' }}>
            <label>Visit Date:</label>
            <input 
              type="date" 
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Notes:</label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes about your visit"
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Photo URL:</label>
            <input 
              type="text" 
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="Optional photo URL"
            />
          </div>

          <button onClick={handleUpdateVisit}>Update Visit</button>
          <button onClick={cancelEdit} style={{ marginLeft: '10px' }}>Cancel</button>
        </div>
      )}

      {/* Visits List */}
      {visits.length > 0 ? (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #333' }}>
              <th style={{ textAlign: 'left', padding: '10px' }}>City</th>
              <th style={{ textAlign: 'left', padding: '10px' }}>Country</th>
              <th style={{ textAlign: 'left', padding: '10px' }}>Date</th>
              <th style={{ textAlign: 'left', padding: '10px' }}>Notes</th>
              <th style={{ textAlign: 'left', padding: '10px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visits.map((visit) => (
              <tr key={visit.visit_id} style={{ borderBottom: '1px solid #ddd' }}>
                <td style={{ padding: '10px' }}>{visit.city}</td>
                <td style={{ padding: '10px' }}>{visit.country}</td>
                <td style={{ padding: '10px' }}>{new Date(visit.visit_date).toLocaleDateString()}</td>
                <td style={{ padding: '10px' }}>
                  {visit.notes 
                    ? visit.notes.length > 50 
                      ? visit.notes.substring(0, 50) + '...' 
                      : visit.notes 
                    : '-'}
                </td>
                <td style={{ padding: '10px' }}>
                  <button onClick={() => startEdit(visit)} style={{ marginRight: '5px' }}>Edit</button>
                  <button onClick={() => handleDeleteVisit(visit.visit_id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No visits yet. Add your first trip!</p>
      )}
    </div>
  );
}
