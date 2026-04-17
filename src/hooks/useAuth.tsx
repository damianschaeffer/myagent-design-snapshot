import { createContext, useContext, useEffect, useState, useRef, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "admin" | "moderator" | "user";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  roles: AppRole[];
  rolesLoaded: boolean;
  hasRole: (role: AppRole) => boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ data: any, error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [rolesLoaded, setRolesLoaded] = useState(false);

  // Guards against hydration-time duplicate events and stale async responses.
  const initialLoadCompleteRef = useRef(false);
  const activeRoleRequestRef = useRef(0);

  useEffect(() => {
    let isMounted = true;

    const fetchUserRoles = async (userId: string) => {
      const requestId = ++activeRoleRequestRef.current;
      const roleCandidates: AppRole[] = ["admin", "moderator", "user"];

      const checks = await Promise.all(
        roleCandidates.map(async (role) => {
          const { data, error } = await supabase.rpc("has_role", {
            _user_id: userId,
            _role: role,
          });
          return { role, hasRole: Boolean(data), error };
        })
      );

      if (!isMounted) return;

      // "Last request wins" — discard stale responses.
      if (requestId !== activeRoleRequestRef.current) return;

      // On transient failure during revalidation, keep existing roles to avoid unmount.
      if (checks.some((check) => check.error)) {
        setRolesLoaded(true);
        return;
      }

      const resolvedRoles = checks
        .filter((check) => check.hasRole)
        .map((check) => check.role);

      setRoles(resolvedRoles);
      setRolesLoaded(true);
    };

    const confirmAndClearSession = async () => {
      const {
        data: { session: confirmedSession },
      } = await supabase.auth.getSession();

      if (!isMounted) return;

      if (!confirmedSession?.user) {
        setSession(null);
        setUser(null);
        setRoles([]);
        setRolesLoaded(true);
        return;
      }

      // Session is actually still valid — restore it.
      setSession(confirmedSession);
      setUser(confirmedSession.user);
      // Don't reset rolesLoaded; keep existing roles visible.
    };

    // Set up auth state listener FIRST
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      // True sign-out: hard clear.
      if (event === "SIGNED_OUT") {
        setSession(null);
        setUser(null);
        setRoles([]);
        setRolesLoaded(true);
        return;
      }

      if (!nextSession?.user) {
        // Ambiguous null-session event — verify before clearing.
        void confirmAndClearSession();
        return;
      }

      setSession(nextSession);
      setUser(nextSession.user);

      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        // If initial load hasn't finished yet, skip — the initial getSession()
        // block below handles the first role fetch.
        if (!initialLoadCompleteRef.current) return;

        // Background revalidation: do NOT reset rolesLoaded to false.
        // This keeps the admin panel mounted while roles refresh silently.
        void fetchUserRoles(nextSession.user.id);
      }
    });

    // THEN check for existing session
    (async () => {
      const {
        data: { session: initialSession },
      } = await supabase.auth.getSession();

      if (!isMounted) return;

      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        await fetchUserRoles(initialSession.user.id);
      } else {
        setRoles([]);
        setRolesLoaded(true);
      }

      if (isMounted) {
        initialLoadCompleteRef.current = true;
        setIsLoading(false);
      }
    })();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const hasRole = (role: AppRole): boolean => {
    return roles.includes(role);
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error as Error | null };
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    const redirectUrl = `${window.location.origin}/`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
        },
      },
    });
    return { data, error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setRoles([]);
    setRolesLoaded(true);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        roles,
        rolesLoaded,
        hasRole,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
