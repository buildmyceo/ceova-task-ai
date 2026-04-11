import { useEffect } from 'react'

function App() {
  useEffect(() => {
    console.log("[App Debug] Barebones App component mounted.");
  }, []);

  console.log("[App Debug] Rendering barebones view...");

  return (
    <div style={{ 
      height: '100vh', 
      width: '100vw', 
      background: '#0a0a0c', 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center', 
      justifyContent: 'center',
      color: 'white',
      fontFamily: 'sans-serif'
    }}>
      <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}>Working</h1>
      <p style={{ color: '#6366f1' }}>React is rendering successfully.</p>
      <div style={{ marginTop: '20px', padding: '10px', border: '1px solid #333', borderRadius: '8px' }}>
        Check the console (F12) for logs.
      </div>
    </div>
  )
}

export default App;

/* --- PREVIOUS LOGIC PRESERVED BELOW (Commented out for debugging) ---
import { useState, useRef, Component } from 'react'
import supabase from './supabaseClient'
import './App.css'

class ErrorBoundary extends Component {
  ... 
}

function AppOriginal() {
  ...
}
*/
