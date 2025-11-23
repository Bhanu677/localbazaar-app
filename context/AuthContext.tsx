import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type UserRole = 'customer' | 'shopkeeper';

type AuthContextType = {
  isAuthenticated: boolean;
  role: UserRole | null;
  phone: string | null;
  loading: boolean;
  login: (phone: string, role: UserRole) => Promise<void>;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const login = async (phoneNumber: string, userRole: UserRole): Promise<void> => {
    return new Promise((resolve) => {
      // Store phone, role, and set authenticated state
      setPhone(phoneNumber);
      setRole(userRole);
      setIsAuthenticated(true);
      // Resolve immediately after state update
      setTimeout(() => resolve(), 0);
    });
  };

  const logout = () => {
    setIsAuthenticated(false);
    setRole(null);
    setPhone(null);
    // Navigation will be handled by app/index.tsx based on auth state changes
  };

  // Initialize loading state - check for existing auth on mount
  useEffect(() => {
    // Simulate checking for existing auth (e.g., from AsyncStorage)
    // In a real app, you'd check AsyncStorage here
    setLoading(false);
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, role, phone, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

