import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

interface ProfileData {
  user: {
    uuid: string;
    username: string;
    email: string;
    bio: string | null;
    createdAt: string;
    isPublic: boolean;
  };
  stats: {
    visitCount: number;
    friendCount: number;
  };
  recentVisits: Array<{
    visit_id: number;
    visit_date: string;
    city_name: string;
    country: string;
  }>;
}

export default function Profile() {
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      const userStr = localStorage.getItem("user");
      if (!userStr) {
        navigate("/login");
        return;
      }

      const user = JSON.parse(userStr);
      
      try {
        const response = await fetch(`http://localhost:3000/api/profile/${user.uuid}`);
        
        if (!response.ok) {
          throw new Error("Failed to fetch profile");
        }

        const data = await response.json();
        setProfileData(data);
        setBio(data.user.bio || "");
        setEmail(data.user.email || "");
        setLoading(false);
      } catch (err) {
        setError("Failed to load profile");
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleSave = async () => {
    if (!profileData) return;

    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`http://localhost:3000/api/profile/${profileData.user.uuid}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ bio, email }),
      });

      if (!response.ok) {
        throw new Error("Failed to update profile");
      }

      const data = await response.json();
      
      // Update localStorage
      localStorage.setItem("user", JSON.stringify(data.user));
      
      // Update local state
      setProfileData({
        ...profileData,
        user: { ...profileData.user, bio: data.user.bio, email: data.user.email }
      });
      
      setIsEditing(false);
      setSuccessMessage("Profile updated successfully!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError("Failed to update profile");
    }
  };

  if (loading) {
    return <div className="profile-container">Loading...</div>;
  }

  if (!profileData) {
    return <div className="profile-container">Profile not found</div>;
  }

  return (
    <div className="profile-container">
      <h2>Profile</h2>

      {error && <div style={{ color: "red", marginBottom: "10px" }}>{error}</div>}
      {successMessage && <div style={{ color: "green", marginBottom: "10px" }}>{successMessage}</div>}

      <div className="profile-stats">
        <div className="stat-item">
          <strong>Places Visited:</strong> {profileData.stats.visitCount}
        </div>
        <div className="stat-item">
          <strong>Friends:</strong> {profileData.stats.friendCount}
        </div>
        <div className="stat-item">
          <strong>Member Since:</strong> {new Date(profileData.user.createdAt).toLocaleDateString()}
        </div>
      </div>

      <div className="profile-field">
        <label>Username:</label>
        <input type="text" value={profileData.user.username} disabled />
      </div>

      <div className="profile-field">
        <label>Email:</label>
        <input 
          type="email" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!isEditing}
        />
      </div>

      <div className="profile-field">
        <label>Bio:</label>
        <textarea 
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Write something about yourself..."
          disabled={!isEditing}
        />
      </div>

      {profileData.recentVisits.length > 0 && (
        <div className="recent-visits">
          <h3>Recent Visits</h3>
          <ul>
            {profileData.recentVisits.map((visit) => (
              <li key={visit.visit_id}>
                {visit.city_name}, {visit.country} - {new Date(visit.visit_date).toLocaleDateString()}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="profile-actions">
        {isEditing ? (
          <>
            <button className="save-btn" onClick={handleSave}>Save</button>
            <button className="cancel-btn" onClick={() => {
              setIsEditing(false);
              setBio(profileData.user.bio || "");
              setEmail(profileData.user.email || "");
            }}>Cancel</button>
          </>
        ) : (
          <button className="edit-btn" onClick={() => setIsEditing(true)}>Edit Profile</button>
        )}
      </div>
    </div>
  );
}
