import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Award, CheckCircle, Printer } from 'lucide-react';
import './Calificaciones.css';

const Calificaciones = () => {
  const { user, role } = useAuth();
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGrades = async () => {
      setLoading(true);
      if (role === 'estudiante' && user) {
        
        // 1. Obtenemos las tareas sin filtrar por null en la DB para prevenir fallos de tipos decimales
        const { data: tasksData, error: taskErr } = await supabase
          .from('tareas_asignadas')
          .select('id, calificacion, tareas(instrucciones)')
          .eq('id_estudiante', user.id);
          
        if(taskErr) console.error("Error cargando tareas:", taskErr);

        // 2. Obtenemos los cursos calificados
        const { data: coursesData, error: courseErr } = await supabase
          .from('inscripciones')
          .select('id, calificacion, cursos(titulo)')
          .eq('id_estudiante', user.id)
          .not('calificacion', 'is', null);
          
        if(courseErr) console.error("Error cargando cursos:", courseErr);

        let combined = [];
        
        if (tasksData) {
          const gradedTasks = tasksData.filter(t => t.calificacion !== null && t.calificacion !== undefined);
          combined = [...combined, ...gradedTasks.map(t => ({ 
            id: 't_' + t.id, 
            tipo: 'Tarea', 
            nombre: t.tareas?.instrucciones || 'Tarea asignada sin nombre', 
            calificacion: t.calificacion,
            icono: '📋'
          }))];
        }
        
        if (coursesData) {
          combined = [...combined, ...coursesData.map(c => ({ 
            id: 'c_' + c.id, 
            tipo: 'Curso', 
            nombre: c.cursos?.titulo || 'Curso', 
            calificacion: c.calificacion,
            icono: '🎓'
          }))];
        }
        
        setGrades(combined);
      }
      setLoading(false);
    };
    
    if (user) {
      fetchGrades();
    }
  }, [user, role]);

  return (
    <div className="animation-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="hide-print">
        <div>
          <h1>{role === 'docente' ? 'Libro de Calificaciones' : 'Mis Calificaciones'}</h1>
          <p style={{color: 'var(--text-secondary)'}}>Sigue tu progreso académico.</p>
        </div>
        {role === 'estudiante' && grades.length > 0 && (
          <button className="btn-primary" onClick={() => window.print()} style={{ backgroundColor: '#4f46e5' }}>
             <Printer size={20} />
             IMPRIMIR BOLETAS
          </button>
        )}
      </div>

      <div className="glass-panel print-panel" style={{ padding: '3rem', textAlign: 'center' }}>
        <Award size={48} style={{ color: 'var(--warning)', margin: '0 auto 1rem' }} className="hide-print" />
        <h3 className="print-title">Boleta de Calificaciones Oficial</h3>
        <p className="hide-print" style={{ color: 'var(--text-muted)', margin: '1rem 0' }}> Aquí se listan las notas que tus maestros te han asignado.</p>
        
        {loading ? (
          <p>Cargando calificaciones...</p>
        ) : role === 'estudiante' ? (
          <div style={{ marginTop: '2rem', textAlign: 'left', background: '#fff', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            {grades.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#6c757d' }}>No tienes calificaciones registradas aún.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {grades.map(g => (
                  <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', border: '1px solid #e9ecef', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span style={{ fontSize: '1.5rem' }}>{g.icono}</span>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                         <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#6c757d', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{g.tipo}</span>
                         <span style={{ fontWeight: '500', color: '#212529' }}>{g.nombre?.substring(0, 70)}{g.nombre?.length > 70 ? '...' : ''}</span>
                      </div>
                    </div>
                    <div style={{ background: '#ecfdf5', color: '#059669', padding: '0.4rem 1rem', borderRadius: '20px', fontWeight: 'bold', minWidth: '90px', textAlign: 'center' }}>
                      {g.calificacion} / 100
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
           <p style={{ color: '#6c757d' }}>Esta vista es solo para el seguimiento individual del alumno. Usa la pestaña "Cursos" o "Tareas" para calificar según corresponda.</p>
        )}
      </div>
    </div>
  );
};

export default Calificaciones;
