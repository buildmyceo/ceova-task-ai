import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'

const Home = () => {
  const navigate = useNavigate();
  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Ceova Task AI</h1>
        <p style={subtitleStyle}>Welcome to your intelligent workspace.</p>
        <button 
          onClick={() => navigate('/dashboard')} 
          style={buttonStyle}
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Dashboard</h1>
        <p style={subtitleStyle}>Dashboard Loaded Successfully</p>
        <button 
          onClick={() => navigate('/')} 
          style={{ ...buttonStyle, background: 'rgba(255,255,255,0.05)', border: '1px solid #333', color: '#94a3b8' }}
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

// Reusable Styles
const containerStyle = {
  height: "100vh",
  background: "#0f172a",
  color: "white",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontFamily: "sans-serif"
};

const cardStyle = {
  padding: "40px",
  borderRadius: "24px",
  background: "#1e293b",
  boxShadow: "0 10px 50px rgba(0,0,0,0.6)",
  textAlign: "center",
  border: "1px solid rgba(255,255,255,0.05)",
  maxWidth: "400px",
  width: "90%"
};

const titleStyle = { 
  fontSize: "2.5rem", 
  marginBottom: "12px", 
  fontWeight: "800",
  letterSpacing: "-0.02em"
};

const subtitleStyle = { 
  color: "#94a3b8", 
  fontSize: "1.1rem",
  marginBottom: "32px"
};

const buttonStyle = {
  padding: "14px 28px",
  background: "linear-gradient(135deg, #6366f1, #4f46e5)",
  color: "white",
  border: "none",
  borderRadius: "12px",
  fontSize: "1rem",
  fontWeight: "600",
  cursor: "pointer",
  transition: "transform 0.2s ease, box-shadow 0.2s ease",
  display: "block",
  width: "100%"
};

export default App;
