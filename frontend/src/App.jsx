import { useEffect } from 'react'

function App() {
  useEffect(() => {
    console.log("[App] UI Baseline Loaded");
  }, []);

  return (
    <div style={{
      height: "100vh",
      background: "#0f172a",
      color: "white",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "sans-serif"
    }}>
      <div style={{
        padding: "40px",
        borderRadius: "24px",
        background: "#1e293b",
        boxShadow: "0 10px 50px rgba(0,0,0,0.6)",
        textAlign: "center",
        border: "1px solid rgba(255,255,255,0.05)"
      }}>
        <h1 style={{ fontSize: "2.5rem", marginBottom: "16px", fontWeight: "800" }}>Ceova Task AI</h1>
        <p style={{ color: "#94a3b8", fontSize: "1.1rem" }}>UI Loaded Successfully</p>
        <div style={{ 
          marginTop: "24px", 
          padding: "12px", 
          background: "rgba(99, 102, 241, 0.1)", 
          borderRadius: "12px", 
          color: "#818cf8",
          fontSize: "0.9rem"
        }}>
          Dependency-free baseline active
        </div>
      </div>
    </div>
  );
}

export default App;
