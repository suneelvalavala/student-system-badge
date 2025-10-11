import { useState } from "react";
import { Container, Box, Typography, TextField, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { nnNO } from "@mui/material/locale";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch("http://localhost:8080/loginapi/login" ,{
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
    
      if (response!=null) {
        const data = await response.json();
        localStorage.setItem("token", data.jwtYoken);
        navigate("/signup"); // replace with /home later
      } else {
        setError("Invalid email or password");
      }
    } catch (err) {
      setError("Server error, please try again.");
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg, #6a11cb, #2575fc)", // gradient background
      }}
    >
      <Container maxWidth="xs">
        <Box
          sx={{
            width: "360px",
            p: 4,
            bgcolor: "#fff",
            borderRadius: "12px",
            boxShadow: "0 8px 25px rgba(0, 0, 0, 0.15)",
            textAlign: "center",
            fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
          }}
        >
          <Typography
            variant="h5"
            sx={{ mb: 3, color: "#333", fontSize: "1.8rem" }}
          >
            Login
          </Typography>
          <form onSubmit={handleSubmit}>
            <TextField
              label="Email"
              type="email"
              variant="outlined"
              fullWidth
              required
              margin="normal"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "8px",
                  "&.Mui-focused fieldset": {
                    borderColor: "#2575fc",
                    boxShadow: "0 0 5px rgba(37, 117, 252, 0.5)",
                  },
                },
              }}
            />
            <TextField
              label="Password"
              type="password"
              variant="outlined"
              fullWidth
              required
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "8px",
                  "&.Mui-focused fieldset": {
                    borderColor: "#2575fc",
                    boxShadow: "0 0 5px rgba(37, 117, 252, 0.5)",
                  },
                },
              }}
            />
            {error && (
              <Typography
                variant="body2"
                sx={{ mt: 1, color: "red", fontSize: "14px" }}
              >
                {error}
              </Typography>
            )}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{
                mt: 2,
                bgcolor: "#2575fc",
                fontSize: "16px",
                borderRadius: "8px",
                "&:hover": { bgcolor: "#1b5dd8" },
              }}
            >
              Login
            </Button>
            <a href="/Signup"
            >
              <Typography
                sx={{ 
                      color: "#0b0303ff" ,
                      mt:3,
                    }}
              >
              Sign_Up
              </Typography>
            </a>
          </form>
        </Box>
      </Container>
    </Box>
  );
}

export default Login;
