import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, Loader2 } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { signIn, signInWithGoogle } = useAuth();

  const selectDemoAccount = async (demoEmail) => {
    setEmail(demoEmail);
    setPassword('123456'); // Contraseña por defecto para pruebas
    setLoading(true);
    setError('');
    
    const { error: signInError } = await signIn(demoEmail, '123456');
    if (signInError) {
      setError(signInError.message);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: signInError } = await signIn(email, password);

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
    }
    // Si no hay error, el AuthContext recibe onAuthStateChange, actualiza los perfiles
    // y el PublicRoute hace la redirección segura y automática, evitando un ping-pong del Router.
  };

  const handleGoogleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error: signInError } = await signInWithGoogle();
    
    if (signInError) {
      setError(signInError.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-form-wrapper">
      <div className="auth-header">
        <h1>Bienvenido de nuevo</h1>
        <p>Inicia sesión en la plataforma LMS</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Correo electrónico</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="ejemplo@correo.com"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          <div style={{ display: loading ? 'flex' : 'none' }}><Loader2 className="animate-spin" size={20} /></div>
          <div style={{ display: !loading ? 'flex' : 'none' }}><LogIn size={20} /></div>
          Ingresar
        </button>

        <div className="divider" style={{ display: 'flex', alignItems: 'center', textAlign: 'center', margin: '1.5rem 0', color: 'var(--text-muted)' }}>
          <hr style={{ flex: 1, border: 'none', borderBottom: '1px solid var(--border-color)', margin: '0 10px' }}/>
          <span>O continuar con</span>
          <hr style={{ flex: 1, border: 'none', borderBottom: '1px solid var(--border-color)', margin: '0 10px' }}/>
        </div>

        <button type="button" className="btn-secondary" onClick={handleGoogleLogin} disabled={loading} style={{ width: '100%', display: 'flex', gap: '0.5rem', justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', color: '#3c4043', border: '1px solid #dadce0' }}>
          <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Iniciar sesión con Google
        </button>

        {/* Sección de Cuentas de Prueba */}
        <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid #e9ecef' }}>
          <p style={{ fontSize: '14px', color: '#6c757d', marginBottom: '1rem', textAlign: 'center', fontWeight: '500' }}>Acceso Rápido de Prueba (Demo)</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <button type="button" onClick={() => selectDemoAccount('admin@lmsramos.com')} disabled={loading} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #dee2e6', backgroundColor: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'background 0.2s' }}>
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#495057' }}>Administrador</span>
              <span style={{ fontSize: '12px', color: '#adb5bd' }}>admin@lmsramos.com</span>
            </button>
            <button type="button" onClick={() => selectDemoAccount('leomoreno.15@tese.edu')} disabled={loading} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #dee2e6', backgroundColor: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'background 0.2s' }}>
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#495057' }}>Maestro</span>
              <span style={{ fontSize: '12px', color: '#adb5bd' }}>leomoreno.15@tese.edu</span>
            </button>
            <button type="button" onClick={() => selectDemoAccount('gaborav.15@gmail.com')} disabled={loading} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #dee2e6', backgroundColor: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'background 0.2s' }}>
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#495057' }}>Alumno</span>
              <span style={{ fontSize: '12px', color: '#adb5bd' }}>gaborav...</span>
            </button>
          </div>
        </div>

      </form>

      <div className="auth-footer">
        ¿No tienes una cuenta? <Link to="/register">Regístrate aquí</Link>
      </div>
    </div>
  );
};

export default Login;
