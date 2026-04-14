import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { UserPlus, Loader2 } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    id_rol: ''
  });
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRoles = async () => {
      const { data, error } = await supabase.from('roles').select('*');
      if (!error && data) {
        setRoles(data);
      }
    };
    fetchRoles();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. SignUp in Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });

      if (authError) throw authError;

      // Ensure user was registered (Auth triggers or direct insert)
      const userId = authData?.user?.id;
      if (userId) {
        // Generate DiceBear Avatar
        const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(formData.nombre + formData.apellido)}`;

        // We handle inserting into perfiles manually here if the DB trigger doesn't exist.
        // If trigger exists and inserts default, we update it.
        const { error: profileError } = await supabase.from('perfiles').upsert({
          id: userId,
          nombre: formData.nombre,
          apellido: formData.apellido,
          id_rol: formData.id_rol,
          avatar_url: avatarUrl
        });

        if (profileError) throw profileError;

        // Auto config setup
        await supabase.from('configuracion_usuario').upsert({
          id_usuario: userId
        });
      }

      setLoading(false);
      if (!authData.session) {
        alert("¡Cuenta creada exitosamente! IMPORTANTE: Si tienes activada la 'Confirmación de Correo' en Supabase, revisa tu bandeja de entrada o desactiva esa opción en tu panel de Supabase (Authentication > Providers > Email) para desarrollo. Regresando al iniciador de sesión...");
        navigate('/login');
      }
      // If session exists, user is logged in natively and Router will move them automatically.
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-form-wrapper">
      <div className="auth-header">
        <h1>Crear cuenta</h1>
        <p>Únete a la plataforma educativa</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label htmlFor="nombre">Nombre</label>
            <input id="nombre" name="nombre" type="text" value={formData.nombre} onChange={handleChange} required />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label htmlFor="apellido">Apellido</label>
            <input id="apellido" name="apellido" type="text" value={formData.apellido} onChange={handleChange} required />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="id_rol">Perfil de usuario</label>
          <select id="id_rol" name="id_rol" value={formData.id_rol} onChange={handleChange} required>
            <option value="">Selecciona tu rol...</option>
            {roles.filter(r => r.nombre_rol !== 'admin').map(r => {
              const label = r.nombre_rol === 'estudiante' ? 'Alumno' : r.nombre_rol === 'docente' ? 'Maestro' : r.nombre_rol;
              return <option key={r.id} value={r.id}>{label}</option>
            })}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="email">Correo electrónico</label>
          <input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required />
        </div>

        <div className="form-group">
          <label htmlFor="password">Contraseña</label>
          <input id="password" name="password" type="password" value={formData.password} onChange={handleChange} required />
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          <div style={{ display: loading ? 'flex' : 'none' }}><Loader2 className="animate-spin" size={20} /></div>
          <div style={{ display: !loading ? 'flex' : 'none' }}><UserPlus size={20} /></div>
          Registrarse
        </button>
      </form>

      <div className="auth-footer">
        ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
      </div>
    </div>
  );
};

export default Register;
