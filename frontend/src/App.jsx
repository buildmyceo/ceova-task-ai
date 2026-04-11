import { BrowserRouter, Routes, Route } from 'react-router-dom'

function App() {
  return (
    <BrowserRouter>
      <div style={{
        minHeight: "100vh",
        background: "#0f172a",
        color: "white",
        fontFamily: "sans-serif",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center"
      }}>
        <Routes>
          <Route path="/" element={
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ fontSize: '3rem' }}>Home</h1>
              <p style={{ color: '#94a3b8' }}>Minimal routing active.</p>
              <a href="/dashboard" style={{ color: '#6366f1', textDecoration: 'underline' }}>Go to Dashboard</a>
            </div>
          } />
          <Route path="/dashboard" element={
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ fontSize: '3rem' }}>Dashboard</h1>
              <p style={{ color: '#94a3b8' }}>Dashboard Loaded Successfully.</p>
              <a href="/" style={{ color: '#6366f1', textDecoration: 'underline' }}>Go to Home</a>
            </div>
          } />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
