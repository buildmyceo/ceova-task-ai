import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    console.log("[AuthProvider] Mounting...");
    try {
      const { data } = supabase.auth.onAuthStateChange(
        (event, session) => {
          console.log("[AuthProvider] Auth event:", event);
          setUser(session?.user || null);
        }
      );

      return () => {
        if (data?.subscription) {
          data.subscription.unsubscribe();
        }
      };
    } catch (err) {
      console.error("[AuthProvider] Auth crash:", err);
    }
  }, []);

  return children;
}
