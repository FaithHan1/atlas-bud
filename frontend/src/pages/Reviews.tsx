import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface Review {
  review_id: number;
  visit_id: number;
  review_text: string;
  photo_url: string | null;
  created_at: string;
  visit_date: string;
  place_id: number;
  city: string;
  country: string;
}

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
  created_at: string;
  population: number | null;
  short_description: string | null;
  budget_level: string | null;
}

interface PlaceReview {
  review_id: number;
  visit_id: number;
  review_text: string;
  photo_url: string | null;
  created_at: string;
  visit_date: string;
  user_uuid: string;
  username: string;
}

interface Place {
  place_id: number;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  short_description: string | null;
  review_count?: number; 
}

export default function Reviews() {
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [visitsWithoutReviews, setVisitsWithoutReviews] = useState<Visit[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);

  // Form fields for adding review
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  // Place search
  const [showPlaceSearch, setShowPlaceSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [placeReviews, setPlaceReviews] = useState<PlaceReview[]>([]);

  const navigate = useNavigate();
  const API_URL = 'http://localhost:3000';

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/login');
      return;
    }

    const user = JSON.parse(userStr);

    try {
      setLoading(true);

      // Load user's reviews
      const reviewsResponse = await fetch(`${API_URL}/api/reviews/user/${user.uuid}`);
      if (!reviewsResponse.ok) throw new Error('Failed to fetch reviews');
      const reviewsData = await reviewsResponse.json();
      setMyReviews(reviewsData);

      // Load user's visits
      const visitsResponse = await fetch(`${API_URL}/api/visits/${user.uuid}`);
      if (!visitsResponse.ok) throw new Error('Failed to fetch visits');
      const visitsData = await visitsResponse.json();

      // Filter visits that don't have reviews
      const reviewedVisitIds = new Set(reviewsData.map((r: Review) => r.visit_id));
      const unreviewed = visitsData.filter((v: Visit) => !reviewedVisitIds.has(v.visit_id));
      setVisitsWithoutReviews(unreviewed);

      setLoading(false);
    } catch (err) {
      setError('Failed to load data');
      setLoading(false);
    }
  };

  const searchPlaces = async () => {
    if (!searchQuery.trim()) return;

    try {
      const response = await fetch(`${API_URL}/api/places/search?query=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error('Search failed');
      const data = await response.json();
      setSearchResults(data);
    } catch (err) {
      setError('Failed to search places');
    }
  };

  const loadPlaceReviews = async (place: Place) => {
    try {
      setSelectedPlace(place);
      const response = await fetch(`${API_URL}/api/reviews/place/${place.place_id}`);
      if (!response.ok) throw new Error('Failed to fetch reviews');
      const data = await response.json();
      setPlaceReviews(data);
    } catch (err) {
      setError('Failed to load place reviews');
    }
  };

  const handleAddReview = async () => {
    if (!selectedVisit || !reviewText.trim()) {
      setError('Please select a visit and enter review text');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitId: selectedVisit.visit_id,
          reviewText,
          photoUrl: photoUrl || null,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create review');
      }

      setShowAddForm(false);
      setSelectedVisit(null);
      setReviewText('');
      setPhotoUrl('');
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to create review');
    }
  };

  const handleUpdateReview = async () => {
    if (!editingReview || !reviewText.trim()) {
      setError('Review text is required');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/reviews/${editingReview.review_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewText,
          photoUrl: photoUrl || null,
        }),
      });

      if (!response.ok) throw new Error('Failed to update review');

      setEditingReview(null);
      setReviewText('');
      setPhotoUrl('');
      loadData();
    } catch (err) {
      setError('Failed to update review');
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm('Are you sure you want to delete this review?')) return;

    try {
      const response = await fetch(`${API_URL}/api/reviews/${reviewId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete review');
      loadData();
    } catch (err) {
      setError('Failed to delete review');
    }
  };

  const startEdit = (review: Review) => {
    setEditingReview(review);
    setReviewText(review.review_text);
    setPhotoUrl(review.photo_url || '');
  };

  const cancelEdit = () => {
    setEditingReview(null);
    setReviewText('');
    setPhotoUrl('');
  };

  const cancelAdd = () => {
    setShowAddForm(false);
    setSelectedVisit(null);
    setReviewText('');
    setPhotoUrl('');
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  // If viewing place reviews
  if (selectedPlace) {
    return (
      <div>
        <button onClick={() => { setSelectedPlace(null); setPlaceReviews([]); }} style={{ marginBottom: '20px' }}>
          ← Back to Reviews
        </button>

        <h2>Reviews for {selectedPlace.city}, {selectedPlace.country}</h2>

        {placeReviews.length > 0 ? (
          <div>
            {placeReviews.map((review) => (
              <div key={review.review_id} style={{ 
                border: '1px solid #ddd', 
                borderRadius: '8px', 
                padding: '15px', 
                marginBottom: '15px' 
              }}>
                <div style={{ marginBottom: '10px' }}>
                  <strong>{review.username}</strong>
                  <span style={{ marginLeft: '10px', color: '#666', fontSize: '14px' }}>
                    Visited: {new Date(review.visit_date).toLocaleDateString()}
                  </span>
                  <span style={{ marginLeft: '10px', color: '#666', fontSize: '14px' }}>
                    Reviewed: {new Date(review.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p>{review.review_text}</p>
                {review.photo_url && (
                  <div style={{ marginTop: '10px' }}>
                    <img src={review.photo_url} alt="Review" style={{ maxWidth: '300px', borderRadius: '4px' }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p>No reviews yet for this place.</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <h2>Reviews</h2>

      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}

      <div style={{ marginBottom: '20px' }}>
        {!showAddForm && !showPlaceSearch && (
          <>
            <button onClick={() => setShowAddForm(true)} style={{ marginRight: '10px' }}>
              + Add Review
            </button>
            <button onClick={() => setShowPlaceSearch(true)}>
              Search Place Reviews
            </button>
          </>
        )}
      </div>

      {/* Add Review Form */}
      {showAddForm && !editingReview && (
        <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '5px' }}>
          <h3>Add Review</h3>

          <div style={{ marginBottom: '15px' }}>
            <label>Select Visit:</label>
            <select 
              value={selectedVisit?.visit_id?.toString() || ''} 
              onChange={(e) => {
                const visitId = e.target.value;
                if (visitId) {
                  const visit = visitsWithoutReviews.find(v => v.visit_id.toString() === visitId);
                  setSelectedVisit(visit || null);
                } else {
                  setSelectedVisit(null);
                }
              }}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            >
              <option value="">-- Select a visit --</option>
              {visitsWithoutReviews.map((visit) => (
                <option key={visit.visit_id} value={visit.visit_id.toString()}>
                  {visit.city}, {visit.country} - {new Date(visit.visit_date).toLocaleDateString()}
                </option>
              ))}
            </select>
            {selectedVisit && (
              <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#e8f5e9', borderRadius: '4px' }}>
                <strong>Selected:</strong> {selectedVisit.city}, {selectedVisit.country}
              </div>
            )}
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Review:</label>
            <textarea 
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Write your review..."
              rows={5}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Photo URL (optional):</label>
            <input 
              type="text" 
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="Optional photo URL"
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </div>

          <button onClick={handleAddReview}>Add Review</button>
          <button onClick={cancelAdd} style={{ marginLeft: '10px' }}>Cancel</button>
        </div>
      )}

      {/* Edit Review Form */}
      {editingReview && (
        <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '5px' }}>
          <h3>Edit Review</h3>
          <p><strong>Place:</strong> {editingReview.city}, {editingReview.country}</p>

          <div style={{ marginBottom: '15px' }}>
            <label>Review:</label>
            <textarea 
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Write your review..."
              rows={5}
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Photo URL (optional):</label>
            <input 
              type="text" 
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="Optional photo URL"
              style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            />
          </div>

          <button onClick={handleUpdateReview}>Update Review</button>
          <button onClick={cancelEdit} style={{ marginLeft: '10px' }}>Cancel</button>
        </div>
      )}

      {/* Place Search */}
      {showPlaceSearch && (
        <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '5px' }}>
          <h3>Search Place Reviews</h3>

          <div style={{ marginBottom: '15px' }}>
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter city or country name"
              style={{ marginRight: '10px', padding: '8px' }}
            />
            <button onClick={searchPlaces}>Search</button>
            <button onClick={() => { setShowPlaceSearch(false); setSearchResults([]); setSearchQuery(''); }} style={{ marginLeft: '10px' }}>
              Cancel
            </button>
          </div>

          {searchResults.length > 0 && (
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #333' }}>
                    <th style={{ textAlign: 'left', padding: '10px' }}>City</th>
                    <th style={{ textAlign: 'left', padding: '10px' }}>Country</th>
                    <th style={{ textAlign: 'left', padding: '10px' }}>Review Number</th>
                  </tr>
                </thead>
                <tbody>
                  {searchResults.map((place) => (
                    <tr key={place.place_id} style={{ borderBottom: '1px solid #ddd' }}>
                      <td style={{ padding: '10px' }}>{place.city}</td>
                      <td style={{ padding: '10px' }}>{place.country}</td>
                      <td style={{ padding: '10px' }}>
                      {place.review_count ?? 0}   
                      </td>
                      <td style={{ padding: '10px' }}>
                        <button onClick={() => loadPlaceReviews(place)}>
                          View Reviews
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* My Reviews List */}
      <h3>My Reviews ({myReviews.length})</h3>
      {myReviews.length > 0 ? (
        <div>
          {myReviews.map((review) => (
            <div key={review.review_id} style={{ 
              border: '1px solid #ddd', 
              borderRadius: '8px', 
              padding: '15px', 
              marginBottom: '15px' 
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '10px' }}>
                <div>
                  <h4 style={{ margin: 0, marginBottom: '5px' }}>{review.city}, {review.country}</h4>
                  <span style={{ color: '#666', fontSize: '14px' }}>
                    Visited: {new Date(review.visit_date).toLocaleDateString()} | 
                    Reviewed: {new Date(review.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <button onClick={() => startEdit(review)} style={{ marginRight: '5px' }}>Edit</button>
                  <button onClick={() => handleDeleteReview(review.review_id)}>Delete</button>
                </div>
              </div>
              <p>{review.review_text}</p>
              {review.photo_url && (
                <div style={{ marginTop: '10px' }}>
                  <img src={review.photo_url} alt="Review" style={{ maxWidth: '300px', borderRadius: '4px' }} />
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p>No reviews yet. Add your first review!</p>
      )}

      {visitsWithoutReviews.length > 0 && !showAddForm && (
        <div style={{ marginTop: '30px', padding: '15px', backgroundColor: '#f9f9f9', borderRadius: '5px' }}>
          <p><strong>Tip:</strong> You have {visitsWithoutReviews.length} visit(s) without reviews. Click "Add Review" to share your experience!</p>
        </div>
      )}
    </div>
  );
}
