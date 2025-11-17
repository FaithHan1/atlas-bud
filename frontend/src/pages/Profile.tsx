export default function Profile() {
  return (
    <div className="profile-container">
      <h2>Profile</h2>

      <div className="profile-field">
        <label>Username:</label>
        <input type="text" placeholder="username" />
      </div>

      <div className="profile-field">
        <label>Password:</label>
        <input type="password" placeholder="********" />
      </div>

      <div className="profile-field">
        <label>Bio:</label>
        <textarea placeholder="Write something..."></textarea>
      </div>

      <div className="profile-field">
        <label>Home city:</label>
        <input type="text" placeholder="City" />
      </div>

      <div className="profile-field">
        <label>Show map to friends:</label>
        <input type="text" placeholder="Y / N" />
      </div>

      <button className="save-btn">Save</button>
    </div>
  );
}
