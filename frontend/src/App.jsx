import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import { useAuth } from './AuthProvider'

function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async () => {
    console.log("[Auth] Triggering Google Sign-In...");
    try {
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin }
      });
    } catch (err) {
      console.error("[Auth] Login error:", err);
    }
  };

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Ceova AI</h1>
        <p style={subtitleStyle}>Premium Task Engine</p>
        
        {user ? (
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#10b981', marginBottom: '20px', fontWeight: '500' }}>
              Connected: {user.email}
            </p>
            <button onClick={() => navigate('/dashboard')} style={buttonStyle}>
              Go to Dashboard
            </button>
          </div>
        ) : (
          <button onClick={handleLogin} style={buttonStyle}>
            Sign in with Google
          </button>
        )}
      </div>
      <SystemStatus />
    </div>
  );
}

function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h1 style={titleStyle}>Dashboard</h1>
        {loading ? (
          <p style={subtitleStyle}>Syncing records...</p>
        ) : user ? (
          <p style={{ ...subtitleStyle, color: '#10b981' }}>Workspace active for {user.email}</p>
        ) : (
          <p style={{ ...subtitleStyle, color: '#ef4444' }}>Unauthorized access</p>
        )}
        
        <button 
          onClick={() => navigate('/')} 
          style={{ ...buttonStyle, background: 'rgba(255,255,255,0.05)', border: '1px solid #333', color: '#94a3b8', marginTop: '10px' }}
        >
          Back to Home
        </button>
      </div>
      <SystemStatus />
    </div>
  );
}

function SystemStatus() {
  const { user, loading } = useAuth();
  const [dbStatus, setDbStatus] = useState("Checking...");

  useEffect(() => {
    const checkDb = async () => {
      // Simple probe to verify connection
      const { error } = await supabase.auth.getSession();
      setDbStatus(error ? "Disconnected" : "Active");
    };
    checkDb();
  }, []);

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      fontSize: '0.8rem',
      color: '#475569',
      display: 'flex',
      gap: '20px',
      background: 'rgba(15, 23, 42, 0.8)',
      padding: '8px 16px',
      borderRadius: '20px',
      border: '1px solid rgba(255,255,255,0.05)',
      backdropFilter: 'blur(10px)'
    }}>
      <span>Auth: <b style={{ color: loading ? '#f59e0b' : '#10b981' }}>{loading ? 'SYNCING' : 'READY'}</b></span>
      <span>Engine: <b style={{ color: dbStatus === 'Active' ? '#10b981' : '#ef4444' }}>{dbStatus}</b></span>
      <span>User: <b style={{ color: user ? '#6366f1' : '#475569' }}>{user ? 'LOGGED_IN' : 'GUEST'}</b></span>
    </div>
  );
}

function App() {
  const { loading } = useAuth();

  if (typeof window === "undefined") return null;

  if (loading) {
    return (
      <div style={containerStyle}>
        <div className="loader-spinner" style={{ border: '3px solid rgba(99, 102, 241, 0.1)', borderTop: '3px solid #6366f1', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite' }}></div>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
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

// Design System
const containerStyle = {
  minHeight: "100vh",
  background: "#0a0a0c",
  color: "white",
  fontFamily: "'Inter', sans-serif",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center"
};

const cardStyle = {
  padding: "48px",
  borderRadius: "32px",
  background: "linear-gradient(145deg, #16161a 0%, #0c0c0e 100%)",
  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
  textAlign: "center",
  border: "1px solid rgba(255,255,255,0.03)",
  width: "360px"
};

const titleStyle = { fontSize: "2.5rem", marginBottom: "8px", fontWeight: "900", letterSpacing: "-0.04em" };
const subtitleStyle = { color: "#64748b", fontSize: "1rem", marginBottom: "32px", letterSpacing: "0.02em" };

const buttonStyle = {
  padding: "16px 32px",
  background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
  color: "white",
  border: "none",
  borderRadius: "16px",
  fontSize: "1rem",
  fontWeight: "600",
  cursor: "pointer",
  width: "100%",
  transition: "all 0.3s ease",
  boxShadow: "0 10px 15px -3px rgba(99, 102, 241, 0.3)"
};

export default App;
