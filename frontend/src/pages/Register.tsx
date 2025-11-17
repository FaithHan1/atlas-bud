import { Link } from "react-router-dom";
import "./Auth.css";

export default function Register() {
  return (
    <div className="auth-card">
      <h2>Create Account</h2>

      <label>Username:</label>
      <input type="text" />

      <label>Password:</label>
      <input type="password" />

      <label>Confirm Password:</label>
      <input type="password" />

      <button>Sign Up</button>

      <p>
        Already have an account? <Link to="/login">Login here</Link>
      </p>
    </div>
  );
}
