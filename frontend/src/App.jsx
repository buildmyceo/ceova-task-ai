import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'

function Home() {
  const navigate = useNavigate();

  const handleLogin = async () => {
    console.log("[Auth] Initiating login flow...");
    try {
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
    } catch (err) {
      console.error("[Login Crash]", err);
    }
  };

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Ceova AI</h1>
        <p style={subtitleStyle}>Stability First Workspace</p>
        <button onClick={handleLogin} style={buttonStyle}>
          Login with Google
        </button>
        <div style={{ marginTop: '20px' }}>
          <button 
            onClick={() => navigate('/dashboard')} 
            style={{ ...buttonStyle, background: 'rgba(255,255,255,0.05)', border: '1px solid #333', color: '#94a3b8' }}
          >
            Visit Dashboard (Static)
          </button>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Dashboard</h1>
        <p style={{ ...subtitleStyle, color: '#10b981' }}>Static View Active</p>
        <button 
          onClick={() => navigate('/')} 
          style={{ ...buttonStyle, background: 'rgba(255,255,255,0.05)', border: '1px solid #333', color: '#94a3b8' }}
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}

function App() {
  // Safety check for absolute isolation
  if (typeof window === "undefined") {
    return <h1 style={{ color: 'white', textAlign: 'center', marginTop: '50px' }}>Loading...</h1>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

// Minimal Premium Tokens
const containerStyle = {
  minHeight: "100vh",
  background: "#0f172a",
  color: "white",
  fontFamily: "sans-serif",
  display: "flex",
  alignItems: "center",
  justifyContent: "center"
};

const cardStyle = {
  padding: "40px",
  borderRadius: "24px",
  background: "#1e293b",
  boxShadow: "0 10px 50px rgba(0,0,0,0.6)",
  textAlign: "center",
  border: "1px solid rgba(255,255,255,0.05)",
  width: "320px"
};

const titleStyle = { fontSize: "2.5rem", marginBottom: "12px", fontWeight: "800" };
const subtitleStyle = { color: "#94a3b8", fontSize: "1.1rem", marginBottom: "32px" };

const buttonStyle = {
  padding: "14px 28px",
  background: "linear-gradient(135deg, #6366f1, #4f46e5)",
  color: "white",
  border: "none",
  borderRadius: "12px",
  fontSize: "1rem",
  fontWeight: "600",
  cursor: "pointer",
  width: "100%"
};

export default App;
