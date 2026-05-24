import { createContext, useContext, useEffect, useState, ReactNode } from "react";

const COOKIE_NAME = "bookclub_user_id";
const COOKIE_DAYS = 365;

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop()?.split(";").shift() ?? null;
  }
  return null;
}

function setCookie(name: string, value: string, days: number) {
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
}

interface UserContextValue {
  currentUserId: number | null;
  setCurrentUserId: (id: number | null) => void;
  clearUser: () => void;
  isLoaded: boolean;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentUserId, setCurrentUserIdState] = useState<number | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const stored = getCookie(COOKIE_NAME);
    if (stored) {
      const parsed = parseInt(stored, 10);
      if (!isNaN(parsed)) {
        setCurrentUserIdState(parsed);
      }
    }
    setIsLoaded(true);
  }, []);

  const setCurrentUserId = (id: number | null) => {
    setCurrentUserIdState(id);
    if (id !== null) {
      setCookie(COOKIE_NAME, String(id), COOKIE_DAYS);
    } else {
      deleteCookie(COOKIE_NAME);
    }
  };

  const clearUser = () => setCurrentUserId(null);

  return (
    <UserContext.Provider value={{ currentUserId, setCurrentUserId, clearUser, isLoaded }}>
      {children}
    </UserContext.Provider>
  );
}

export function useCurrentUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useCurrentUser must be used within UserProvider");
  return ctx;
}
