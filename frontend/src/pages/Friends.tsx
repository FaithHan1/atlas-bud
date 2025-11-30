import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface Friend {
  friendship_id: number;
  status: string;
  friend_uuid: string;
  friend_username: string;
  friend_email: string;
  requested_at: string;
}

interface User {
  uuid: string;
  username: string;
  email: string;
  bio: string | null;
}

export default function Friends() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const navigate = useNavigate();
  const API_URL = 'http://localhost:3000';

  useEffect(() => {
    loadFriends();
  }, []);

  const loadFriends = async () => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/login');
      return;
    }

    const user = JSON.parse(userStr);

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/friends/${user.uuid}`);

      if (!response.ok) {
        throw new Error('Failed to fetch friends');
      }

      const data = await response.json();
      setFriends(data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load friends');
      setLoading(false);
    }
  };

  const searchUsers = async () => {
    if (!searchQuery.trim()) return;

    const userStr = localStorage.getItem('user');
    if (!userStr) return;
    const user = JSON.parse(userStr);

    try {
      const response = await fetch(
        `${API_URL}/api/users/search?query=${encodeURIComponent(searchQuery)}&excludeUserId=${user.uuid}`
      );

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      setSearchResults(data);
    } catch (err) {
      setError('Failed to search users');
    }
  };

  const sendFriendRequest = async (friendId: string) => {
    const userStr = localStorage.getItem('user');
    if (!userStr) return;
    const user = JSON.parse(userStr);

    try {
      const response = await fetch(`${API_URL}/api/friends/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uuid, friendId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to send friend request');
      }

      alert('Friend request sent!');
      setShowAddFriend(false);
      setSearchQuery('');
      setSearchResults([]);
      loadFriends();
    } catch (err: any) {
      setError(err.message || 'Failed to send friend request');
    }
  };

  const acceptFriendRequest = async (friendshipId: number) => {
    try {
      const response = await fetch(`${API_URL}/api/friends/${friendshipId}/accept`, {
        method: 'PUT',
      });

      if (!response.ok) {
        throw new Error('Failed to accept friend request');
      }

      loadFriends();
    } catch (err) {
      setError('Failed to accept friend request');
    }
  };

  const rejectFriendRequest = async (friendshipId: number) => {
    try {
      const response = await fetch(`${API_URL}/api/friends/${friendshipId}/reject`, {
        method: 'PUT',
      });

      if (!response.ok) {
        throw new Error('Failed to reject friend request');
      }

      loadFriends();
    } catch (err) {
      setError('Failed to reject friend request');
    }
  };

  const removeFriend = async (friendshipId: number) => {
    if (!confirm('Are you sure you want to remove this friend?')) return;

    try {
      const response = await fetch(`${API_URL}/api/friends/${friendshipId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to remove friend');
      }

      loadFriends();
    } catch (err) {
      setError('Failed to remove friend');
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  const acceptedFriends = friends.filter(f => f.status === 'accepted');
  const pendingRequests = friends.filter(f => f.status === 'pending');

  return (
    <div>
      <h2>Friends</h2>

      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}

      {!showAddFriend && (
        <button onClick={() => setShowAddFriend(true)} style={{ marginBottom: '20px' }}>
          + Add Friend
        </button>
      )}

      {/* Add Friend Form */}
      {showAddFriend && (
        <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', borderRadius: '5px' }}>
          <h3>Search Users</h3>
          
          <div style={{ marginBottom: '15px' }}>
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter username"
              style={{ marginRight: '10px' }}
            />
            <button onClick={searchUsers}>Search</button>
            <button onClick={() => {
              setShowAddFriend(false);
              setSearchQuery('');
              setSearchResults([]);
            }} style={{ marginLeft: '10px' }}>Cancel</button>
          </div>

          {searchResults.length > 0 && (
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #333' }}>
                    <th style={{ textAlign: 'left', padding: '10px' }}>Username</th>
                    <th style={{ textAlign: 'left', padding: '10px' }}>Email</th>
                    <th style={{ textAlign: 'left', padding: '10px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {searchResults.map((user) => (
                    <tr key={user.uuid} style={{ borderBottom: '1px solid #ddd' }}>
                      <td style={{ padding: '10px' }}>{user.username}</td>
                      <td style={{ padding: '10px' }}>{user.email}</td>
                      <td style={{ padding: '10px' }}>
                        <button onClick={() => sendFriendRequest(user.uuid)}>
                          Send Request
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

      {/* Pending Friend Requests */}
      {pendingRequests.length > 0 && (
        <div style={{ marginBottom: '30px' }}>
          <h3>Pending Requests ({pendingRequests.length})</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #333' }}>
                <th style={{ textAlign: 'left', padding: '10px' }}>Username</th>
                <th style={{ textAlign: 'left', padding: '10px' }}>Status</th>
                <th style={{ textAlign: 'left', padding: '10px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingRequests.map((friend) => (
                <tr key={friend.friendship_id} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: '10px' }}>{friend.friend_username}</td>
                  <td style={{ padding: '10px' }}>
                    <span style={{ color: 'orange' }}>Pending</span>
                  </td>
                  <td style={{ padding: '10px' }}>
                    <button onClick={() => acceptFriendRequest(friend.friendship_id)} style={{ marginRight: '5px' }}>
                      Accept
                    </button>
                    <button onClick={() => rejectFriendRequest(friend.friendship_id)}>
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Friends List */}
      <h3>My Friends ({acceptedFriends.length})</h3>
      {acceptedFriends.length > 0 ? (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #333' }}>
              <th style={{ textAlign: 'left', padding: '10px' }}>Username</th>
              <th style={{ textAlign: 'left', padding: '10px' }}>Email</th>
              <th style={{ textAlign: 'left', padding: '10px' }}>Friends Since</th>
              <th style={{ textAlign: 'left', padding: '10px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {acceptedFriends.map((friend) => (
              <tr key={friend.friendship_id} style={{ borderBottom: '1px solid #ddd' }}>
                <td style={{ padding: '10px' }}>{friend.friend_username}</td>
                <td style={{ padding: '10px' }}>{friend.friend_email}</td>
                <td style={{ padding: '10px' }}>
                  {new Date(friend.requested_at).toLocaleDateString()}
                </td>
                <td style={{ padding: '10px' }}>
                  <button onClick={() => removeFriend(friend.friendship_id)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No friends yet. Search for users to add friends!</p>
      )}
    </div>
  );
}
