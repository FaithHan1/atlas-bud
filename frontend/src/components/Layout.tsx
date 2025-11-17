import { Link, Outlet, useLocation } from "react-router-dom";
import "./Layout.css";

export default function Layout() {
  const loggedIn = localStorage.getItem("loggedIn") === "true";
  const location = useLocation();

  // Home page should NOT use page-container
  const isHome = location.pathname === "/";

  return (
    <>
      <nav className="navbar">
        <Link to="/">Home</Link>
        <Link to="/trips">My Trips</Link>
        <Link to="/friends">Friends</Link>
        <Link to="/profile">Profile</Link>

        {loggedIn ? (
          <Link to="/" onClick={() => localStorage.removeItem("loggedIn")}>
            Logout
          </Link>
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
