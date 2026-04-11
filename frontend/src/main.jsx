import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

console.log("[Main] React app starting initialization...");

try {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error("Failed to find the root element. Check if <div id='root'></div> exists in index.html");
  }

  const root = ReactDOM.createRoot(rootElement);
  console.log("[Main] Portaling into root...");
  
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  
  console.log("[Main] Render call completed.");
} catch (error) {
  console.error("[Main Critical Crash] Failed to mount React app:", error);
}
