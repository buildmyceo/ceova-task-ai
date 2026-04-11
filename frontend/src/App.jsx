import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import supabase from './supabaseClient'

const Home = ({ user }) => {
  const navigate = useNavigate();

  const handleGoogleLogin = async () => {
    console.log("[Auth] Initiating Google login...");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) console.error("[Auth Error]", error.message);
  };

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Ceova Task AI</h1>
        {user ? (
          <>
            <p style={{ ...subtitleStyle, color: '#10b981', fontWeight: '600' }}>
              Logged in as: {user.email}
            </p>
            <button 
              onClick={() => navigate('/dashboard')} 
              style={buttonStyle}
            >
              Go to Dashboard
            </button>
          </>
        ) : (
          <>
            <p style={subtitleStyle}>Sign in to access your intelligent workspace.</p>
            <button 
              onClick={handleGoogleLogin} 
              style={buttonStyle}
            >
              Sign in with Google
            </button>
          </>
        )}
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
  const [user, setUser] = useState(null);

  useEffect(() => {
    // 1. Initial session check
    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();
      setUser(data.session?.user ?? null);
    };
    checkSession();

    // 2. Auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("[Auth Event]", event);
      setUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home user={user} />} />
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
