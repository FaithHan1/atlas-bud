import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in React-Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface VisitInfo {
  visit_id: number;
  visit_date: string;
  notes: string | null;
  photo_url: string | null;
}

interface MapPlace {
  place_id: number;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  short_description: string | null;
  budget_level: string | null;
  visit_count: number;
  visits: VisitInfo[];
}

interface WorldMapProps {
  userId: string;
  highlightLocations?: Array<{ city: string; country: string }> | null;
}

export default function WorldMap({ userId, highlightLocations }: WorldMapProps) {
  const [places, setPlaces] = useState<MapPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const API_URL = 'http://localhost:3000';

  useEffect(() => {
    loadMapData();
  }, [userId]);

  const loadMapData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/visits/${userId}/map`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch map data');
      }

      const data = await response.json();
      setPlaces(data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load map data');
      setLoading(false);
      console.error(err);
    }
  };

  // Filter places to show only highlighted locations if specified
  const displayPlaces = highlightLocations
    ? places.filter(place =>
        highlightLocations.some(
          loc => loc.city === place.city && loc.country === place.country
        )
      )
    : places;

  // Calculate center based on displayed places
  const mapCenter: [number, number] = displayPlaces.length > 0
    ? [displayPlaces[0].latitude, displayPlaces[0].longitude]
    : places.length > 0
    ? [places[0].latitude, places[0].longitude]
    : [20, 0];

  const mapZoom = displayPlaces.length > 0 ? 4 : places.length > 0 ? 3 : 2;

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '600px',
        fontSize: '1.2rem',
        color: '#666'
      }}>
        Loading your travel map...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '600px',
        fontSize: '1.2rem',
        color: '#d32f2f'
      }}>
        {error}
      </div>
    );
  }

  return (
    <div style={{ height: '600px', width: '100%', borderRadius: '8px', overflow: 'hidden' }}>
      {highlightLocations && displayPlaces.length === 0 && (
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#fff3cd',
          padding: '12px 20px',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          zIndex: 1000,
          color: '#856404',
          fontWeight: 'bold'
        }}>
          You haven't visited any of these locations yet!
        </div>
      )}
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        key={`${mapCenter[0]}-${mapCenter[1]}-${mapZoom}`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {displayPlaces.map((place) => (
          <Marker
            key={place.place_id}
            position={[place.latitude, place.longitude]}
          >
            <Popup maxWidth={300}>
              <div style={{ padding: '8px' }}>
                <h3 style={{ 
                  margin: '0 0 8px 0', 
                  fontSize: '1.1rem', 
                  fontWeight: 'bold',
                  color: '#1976d2'
                }}>
                  {place.city}, {place.country}
                </h3>
                
                {place.short_description && (
                  <p style={{ 
                    margin: '0 0 8px 0', 
                    fontSize: '0.9rem',
                    color: '#666',
                    fontStyle: 'italic'
                  }}>
                    {place.short_description}
                  </p>
                )}

                <div style={{ marginBottom: '8px' }}>
                  <strong>Visits:</strong> {place.visit_count}
                  {place.budget_level && (
                    <span style={{ marginLeft: '12px' }}>
                      <strong>Budget:</strong> {place.budget_level}
                    </span>
                  )}
                </div>

                <div style={{ 
                  maxHeight: '200px', 
                  overflowY: 'auto',
                  borderTop: '1px solid #e0e0e0',
                  paddingTop: '8px'
                }}>
                  {place.visits.map((visit) => (
                    <div 
                      key={visit.visit_id}
                      style={{ 
                        marginBottom: '8px',
                        paddingBottom: '8px',
                        borderBottom: '1px solid #f0f0f0'
                      }}
                    >
                      <div style={{ fontSize: '0.85rem', color: '#1976d2' }}>
                        📅 {new Date(visit.visit_date).toLocaleDateString()}
                      </div>
                      {visit.notes && (
                        <div style={{ 
                          fontSize: '0.85rem', 
                          marginTop: '4px',
                          color: '#444'
                        }}>
                          {visit.notes}
                        </div>
                      )}
                      {visit.photo_url && (
                        <img 
                          src={visit.photo_url} 
                          alt="Visit" 
                          style={{ 
                            width: '100%', 
                            marginTop: '4px',
                            borderRadius: '4px'
                          }} 
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      
      {!highlightLocations && places.length === 0 && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          background: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          textAlign: 'center',
          zIndex: 1000
        }}>
          <h3 style={{ margin: '0 0 8px 0' }}>No visits yet!</h3>
          <p style={{ margin: 0, color: '#666' }}>
            Start adding visits to see them on the map
          </p>
        </div>
      )}
    </div>
  );
}
