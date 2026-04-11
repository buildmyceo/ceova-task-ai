import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

const AuthContext = createContext({ user: null, loading: true });

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("[AuthProvider] Initializing session check...");
    
    // 1. Initial check
    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        setUser(data.session?.user || null);
      } catch (err) {
        console.error("[AuthProvider] Session retrieval error:", err);
      } finally {
        setLoading(false);
      }
    };
    init();

    // 2. Auth state listener
    try {
      const { data } = supabase.auth.onAuthStateChange(
        (event, session) => {
          console.log("[AuthProvider] Auth event:", event);
          setUser(session?.user || null);
          setLoading(false);
        }
      );

      return () => {
        if (data?.subscription) {
          data.subscription.unsubscribe();
        }
      };
    } catch (err) {
      console.error("[AuthProvider] Auth listener crash:", err);
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
