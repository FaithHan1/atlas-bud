import "./Home.css";

export default function Home() {
  return (
    <div className="home-background">
      <div className="home-content">
        <h2>Add new place:</h2>

        <input
          type="text"
          className="location-input"
          placeholder="Enter location"
        />
      </div>
    </div>
  );
}
