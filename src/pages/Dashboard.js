import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { BookOpen, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import './Dashboard.css';

const INSPIRATIONAL_QUOTES = [
  "La educación es el arma más poderosa que puedes usar para cambiar el mundo. - Nelson Mandela",
  "Aprender es descubrir que algo es posible. - Fritz Perls",
  "El genio se hace con 1% de talento y 99% de trabajo. - Albert Einstein",
  "El futuro pertenece a aquellos que creen en la belleza de sus sueños. - Eleanor Roosevelt",
  "No hay ascensor al éxito, tienes que tomar las escaleras. - Zig Ziglar",
  "La mente que se abre a una nueva idea jamás vuelve a su tamaño original. - Albert Einstein",
  "Si crees que la educación es cara, intenta con la ignorancia. - Derek Bok",
  "Nunca consideres el estudio como una obligación, sino como una oportunidad. - Albert Einstein",
  "El aprendizaje es un tesoro que seguirá a su dueño a todas partes. - Proverbio Chino",
  "Educación es lo que queda después de olvidar lo que se ha aprendido en la escuela. - Albert Einstein",
  "La educación no es la preparación para la vida; la educación es la vida en sí misma. - John Dewey",
  "Lo único que interfiere con mi aprendizaje es mi educación. - Albert Einstein"
];

const StatCard = ({ icon, title, value, color }) => (
  <div className="stat-card card hover-trigger">
    <div className={`stat-icon has-bg`} style={{ backgroundColor: `${color}15`, color }}>
      {icon}
    </div>
    <div className="stat-content">
      <h3 className="stat-title">{title}</h3>
      <p className="stat-value">{value}</p>
    </div>
  </div>
);

const Dashboard = () => {
  const { user, profile, role } = useAuth();
  const [stats, setStats] = useState({ cursos: 0, completados: 0, tareas: 0, progresoGeneral: 0 });
  const [quote, setQuote] = useState('');
  const [notifications, setNotifications] = useState([]);
  
  // Tablas de fondo
  const [actividadReciente, setActividadReciente] = useState([]);
  const [vencimientos, setVencimientos] = useState([]);

  useEffect(() => {
    // 1. Frase Aleatoria
    setQuote(INSPIRATIONAL_QUOTES[Math.floor(Math.random() * INSPIRATIONAL_QUOTES.length)]);

    // 2. Fetch Data
    const fetchDashboardData = async () => {
      // Actividad reciente (Traemos notificaciones pasadas como historial)
      const { data: actData } = await supabase.from('notificaciones')
        .select('*')
        .eq('id_usuario', user.id)
        .order('fecha_creacion', { ascending: false })
        .limit(10);
      
      if (actData) {
        setActividadReciente(actData);
        setNotifications(actData.filter(n => !n.leido)); // Notificaciones pendientes arriba
      }

      // ESTADÍSTICAS Y VENCIMIENTOS
      if (role === 'estudiante') {
        // Cursos
        const { data: ins } = await supabase.from('inscripciones').select('*, cursos(titulo)').eq('id_estudiante', user.id);
        const cursosCount = ins ? ins.length : 0;
        const completadosCount = ins ? ins.filter(i => i.progreso_total >= 100).length : 0;
        
        // Tareas Pendientes
        const { data: tas } = await supabase.from('tareas_asignadas').select('*, tareas(instrucciones)').eq('id_estudiante', user.id);
        const tareasCount = tas ? tas.filter(t => t.estado_entrega === 'pendiente').length : 0;
        const tareasComp = tas ? tas.filter(t => t.estado_entrega === 'Entregada' || t.estado_entrega === 'Calificada').length : 0;

        // Progreso General
        const totalAsignaciones = cursosCount + (tas ? tas.length : 0);
        const totalCompletadas = completadosCount + tareasComp;
        const progreso = totalAsignaciones === 0 ? 0 : Math.round((totalCompletadas / totalAsignaciones) * 100);

        setStats({ cursos: cursosCount, completados: completadosCount, tareas: tareasCount, progresoGeneral: progreso });

        // Vencimientos (combinar cursos inscritos y tareas no completadas)
        let venc = [];
        if (ins) {
          ins.forEach(i => {
            if (i.fecha_limite && i.progreso_total < 100) venc.push({ tipo: 'Curso', titulo: i.cursos?.titulo, limite: i.fecha_limite, id: i.id });
          });
        }
        if (tas) {
          tas.forEach(t => {
            if (t.fecha_limite && t.estado_entrega === 'pendiente') venc.push({ tipo: 'Tarea', titulo: t.tareas?.instrucciones.substring(0, 30), limite: t.fecha_limite, id: t.id });
          });
        }
        venc.sort((a,b) => new Date(a.limite).getTime() - new Date(b.limite).getTime());
        setVencimientos(venc.slice(0, 5));

      } else if (role === 'docente' || role === 'admin') {
        const { count: cursosActivos } = await supabase.from('cursos').select('*', { count: 'exact', head: true }).eq('estado', 'activo');
        
        const { data: mTas } = await supabase.from('tareas_asignadas').select('*, tareas(instrucciones)').eq('id_docente', user.id);
        // Tareas pendientes de CALIFICAR por el profe (alumnos le entregaron)
        const pendientesCalificar = mTas ? mTas.filter(t => t.estado_entrega === 'Entregada').length : 0;

        // Progreso del Grupo
        const totalAsignadas = mTas ? mTas.length : 0;
        const entregadasCalificadas = mTas ? mTas.filter(t => t.estado_entrega === 'Calificada').length : 0;
        const progreso = totalAsignadas === 0 ? 0 : Math.round((entregadasCalificadas / totalAsignadas) * 100);

        setStats({ cursos: cursosActivos || 0, tareas: pendientesCalificar, progresoGeneral: progreso });

        // Vencimientos (entregas de alumnos que rebasan limite o próximas a vencer)
        let venc = [];
        if (mTas) {
          mTas.forEach(t => {
            if (t.fecha_limite && t.estado_entrega === 'pendiente') venc.push({ tipo: 'Recepción', titulo: `Esperando de Estudiante`, limite: t.fecha_limite, id: t.id });
          });
        }
        venc.sort((a,b) => new Date(a.limite).getTime() - new Date(b.limite).getTime());
        setVencimientos(venc.slice(0, 5));
      }
    };

    fetchDashboardData();
  }, [user.id, role]);

  return (
    <div className="dashboard animation-slide-up">
      <div className="welcome-banner glass-panel" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.7))' }}>
        <div className="welcome-content">
          <h1>¡Hola de nuevo, {profile?.nombre || 'Usuario'}!</h1>
          <p>
            {role === 'estudiante' 
              ? 'Aquí puedes ver un resumen de tu avance y próximos entregables.' 
              : role === 'admin'
                ? 'Bienvenido al panel de Administración. Crea nuevos cursos y configura evaluaciones globales.'
                : 'Bienvenido al panel de control de profesores. Asigna cursos y califica a tus alumnos.'
            }
          </p>
        </div>
        <div className="welcome-quote" style={{ fontStyle: 'italic', maxWidth: '350px', borderLeft: '4px solid #4F46E5', paddingLeft: '1rem' }}>
          <p>{quote || 'Cargando inspiración...'}</p>
        </div>
      </div>

      {/* Notifications Alert Banner (Red) */}
      {notifications.length > 0 && (
        <div style={{ background: '#FFF1F2', border: '1px solid #E11D48', borderRadius: '12px', padding: '1rem', marginBottom: '2rem' }}>
          <h3 style={{ color: '#E11D48', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span style={{ background: '#E11D48', borderRadius: '50%', width: '10px', height: '10px', display: 'inline-block' }}></span> 
            Tienes {notifications.length} notificaciones nuevas
          </h3>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {notifications.map(n => (
              <li key={n.id} style={{ display: 'flex', flexDirection: 'column', padding: '0.5rem 0', borderBottom: '1px solid rgba(225, 29, 72, 0.2)' }}>
                <strong>{n.titulo}</strong>
                <span className="text-muted" style={{ fontSize: '0.9rem' }}>{n.mensaje}</span>
              </li>
            ))}
          </ul>
          <button className="btn-secondary mt-3 text-sm" onClick={async () => {
            await supabase.from('notificaciones').update({ leido: true }).eq('id_usuario', user.id);
            setNotifications([]);
          }}>
            Marcar todas como leídas
          </button>
        </div>
      )}

      {/* Stats Line */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
        <StatCard 
          icon={<BookOpen size={24} />} 
          title={role === 'estudiante' ? "Cursos Inscritos" : role === 'admin' ? "Total Cursos" : "Cursos Activos"}
          value={stats.cursos} 
          color="#4F46E5" 
        />
        {role === 'estudiante' && (
          <StatCard 
            icon={<CheckCircle size={24} />} 
            title="Temas Completados" 
            value={stats.completados} 
            color="#10B981" 
          />
        )}
        <StatCard 
          icon={<Clock size={24} />} 
          title={role === 'docente' ? "Por Calificar" : "Tareas Pendientes"}
          value={stats.tareas} 
          color="#F59E0B" 
        />
        <StatCard 
          icon={<TrendingUp size={24} />} 
          title="Progreso General" 
          value={`${stats.progresoGeneral}%`} 
          color="#06B6D4" 
        />
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h3>Actividad Reciente</h3>
          </div>
          <div className="card-body">
            {actividadReciente.length === 0 ? (
              <p className="empty-state">No hay actividad reciente para mostrar todavía.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {actividadReciente.map(a => (
                  <li key={a.id} style={{ padding: '0.8rem', background: '#f8fafc', borderRadius: '8px', borderLeft: '4px solid #4F46E5' }}>
                    <p style={{ fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '4px' }}>{a.titulo}</p>
                    <p style={{ fontSize: '0.85rem', color: '#64748b' }}>{a.mensaje}</p>
                    <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '6px' }}>{new Date(a.fecha_creacion).toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Próximos Vencimientos</h3>
          </div>
          <div className="card-body">
            {vencimientos.length === 0 ? (
              <p className="empty-state">No tienes tareas atrasadas ni próximas a vencer.</p>
            ) : (
               <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {vencimientos.map(v => (
                  <li key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.8rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                    <div>
                      <p style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{v.tipo}: {v.titulo}...</p>
                      <p style={{ fontSize: '0.85rem', color: '#ef4444', marginTop: '4px' }}>Límite: {new Date(v.limite).toLocaleString()}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
