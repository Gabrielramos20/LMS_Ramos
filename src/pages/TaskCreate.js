import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Save } from 'lucide-react';

const TaskCreate = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    instrucciones: '',
    puntos_maximos: 100,
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Create new Global Task
    const { data, error } = await supabase.from('tareas').insert([{
      instrucciones: formData.instrucciones,
      puntos_maximos: formData.puntos_maximos,
      id_tema: null // Standalone task
    }]);

    setLoading(false);
    if (!error) {
      alert("¡Tarea Global creada exitosamente!");
      navigate('/tareas');
    } else {
      alert("Error al crear tarea: " + error.message);
    }
  };

  return (
    <div className="animation-slide-up" style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1>Crear Tarea Global</h1>
        <p>Los administradores crean tareas que los maestros luego asignarán a grupos y estudiantes.</p>
      </div>

      <form className="glass-panel" style={{ padding: '2rem' }} onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Instrucciones o Título de la Tarea</label>
            <textarea name="instrucciones" value={formData.instrucciones} onChange={handleChange} rows={4} required style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc' }}></textarea>
          </div>
          
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Puntos Máximos Validados</label>
            <input type="number" name="puntos_maximos" value={formData.puntos_maximos} onChange={handleChange} required style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
            <button type="button" className="btn-secondary" onClick={() => navigate('/tareas')}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              <Save size={20} style={{ marginRight: '8px' }} /> Guardar Tarea Global
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default TaskCreate;
