// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/login/Login";
import Signup from "./components/signup/Signup";

function App() {
  // Example: simple auth check using token in localStorage
  const isAuthenticated = !!localStorage.getItem("token");

  return (
    <Router>
      <Routes>
        {/* Redirect to login if not authenticated */}
        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/home" /> : <Navigate to="/login" />}
        />

        {/* Login Page */}
        <Route path="/login" element={<Login />} />

        {/* Signup Page */}
        <Route path="/signup" element={<Signup />} />

        {/* Home Page Placeholder */}
        <Route
          path="/home"
          element={
            isAuthenticated ? (
              <h1 style={{ textAlign: "center", marginTop: "50px" }}>
                Welcome to Home Page
              </h1>
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        {/* Catch-all route */}
        <Route path="*" element={<h1>404 Page Not Found</h1>} />
      </Routes>
    </Router>
  );
}

export default App;
