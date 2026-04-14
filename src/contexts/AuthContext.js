import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadData = async (session) => {
      if (session?.user) {
        await fetchUserProfile(session.user);
      } else {
        setUser(null);
        setRole(null);
        setProfile(null);
      }
      if (mounted) setLoading(false);
    };

    // Obtenemos la sesion inicial
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) loadData(session);
    });

    // Escuchamos los cambios
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) loadData(session);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const fetchUserProfile = async (authUser) => {
    try {
      // Fetch profile and role info first
      const { data: profileData, error: profileError } = await supabase
        .from('perfiles')
        .select(`
          *,
          roles (nombre_rol)
        `)
        .eq('id', authUser.id)
        .single();
        
      if (profileError) {
        console.error("Error fetching profile", profileError);
      }      if (profileData) {
        setProfile(profileData);
        setRole(profileData.roles?.nombre_rol);
      }
      
      setUser(authUser);
    } catch (error) {
      console.error("Unexpected auth error:", error);
    }
  };

  const signIn = async (email, password) => {
    return supabase.auth.signInWithPassword({ email, password });
  };

  const signInWithGoogle = async () => {
    return supabase.auth.signInWithOAuth({ 
      provider: 'google',
      options: { redirectTo: window.location.origin + '/dashboard' }
    });
  };

  const signOut = async () => {
    return supabase.auth.signOut();
  };

  const value = {
    user,
    role, // 'admin', 'docente', 'estudiante'
    profile,
    loading,
    signIn,
    signInWithGoogle,
    signOut
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          Cargando plataforma...
        </div>
      ) : children}
    </AuthContext.Provider>
  );
};
