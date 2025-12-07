import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import "./Layout.css";

export default function Layout() {
  const loggedIn = localStorage.getItem("loggedIn") === "true";
  const location = useLocation();
  const navigate = useNavigate();

  // Home page should NOT use page-container
  const isHome = location.pathname === "/";

  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <>
      <nav className="navbar">
          <Link to="/">Home</Link>
          <Link to="/trips">My Trips</Link>
          <Link to="/friends">Friends</Link>
          <Link to="/reviews">Reviews</Link>
          <Link to="/profile">Profile</Link>
          <Link to="/recommendations">Recommendations</Link>


        {loggedIn ? (
          <button onClick={handleLogout} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: "inherit" }}>
            Logout
          </button>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </nav>

      {/* Home gets NO page-container */}
      {isHome ? (
        <Outlet />
      ) : (
        <div className="page-container">
          <Outlet />
        </div>
      )}

      <footer className="footer">© 2025 AtlasBud</footer>
    </>
  );
}
