import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { supabase } from './supabaseClient'

const Home = () => {
  useEffect(() => {
    let subscription;
    try {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        console.log("[Auth Event]", event);
        if (session?.user) {
          console.log("[Auth Success] User detected, redirecting...");
          window.location.href = "/dashboard";
        }
      });
      subscription = data.subscription;
    } catch (err) {
      console.error("[Auth Listener Error]", err);
    }
    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const handleLogin = async () => {
    console.log("[Auth] Initiating login...");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) console.error("[Auth Provider Error]", error.message);
    } catch (err) {
      console.error("[Login Crash]", err);
    }
  };

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Ceova AI</h1>
        <p style={subtitleStyle}>Safe Auth Baseline</p>
        <button 
          onClick={handleLogin} 
          style={buttonStyle}
        >
          Login with Google
        </button>
      </div>
    </div>
  );
};

const Dashboard = () => {
  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Dashboard</h1>
        <p style={{ ...subtitleStyle, color: '#10b981' }}>User logged in successfully</p>
        <a href="/" style={{ color: '#6366f1', textDecoration: 'none', fontSize: '0.9rem' }}>← Logout / Back</a>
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

// Minimal Premium Styles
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
