import { useEffect, useContext } from "react";
import { router } from "expo-router";
import { AuthContext } from "../context/AuthContext";

export default function Index() {
  // Use useContext directly to safely check if provider is available
  const authContext = useContext(AuthContext);

  // 🚫 Don't navigate until everything is mounted and ready
  useEffect(() => {
    // If AuthProvider is not ready yet, redirect to login after a delay
    if (!authContext) {
      const timer = setTimeout(() => {
        router.replace("/(auth)/login");
      }, 200);
      return () => clearTimeout(timer);
    }

    const { isAuthenticated, role, loading } = authContext;

    if (loading) return; // ⏳ wait for auth to finish checking local storage

    // Small delay to ensure router is ready
    const timer = setTimeout(() => {
      // Immediate navigation when auth state changes
      if (isAuthenticated && role) {
        if (role === "customer") {
          router.replace("/(customer)");
        } else if (role === "shopkeeper") {
          router.replace("/(shopkeeper)");
        }
      } else if (!isAuthenticated && !loading) {
        router.replace("/(auth)/login");
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [authContext]);

  // 👇 Return null so nothing is rendered during redirect
  return null;
}
