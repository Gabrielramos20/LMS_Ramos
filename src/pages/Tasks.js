import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';
import { FileText, Loader2, Send, CheckCircle, Trash2 } from 'lucide-react';
import './Courses.css'; 

const Tasks = () => {
  const { user, profile, role } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Student assignment modal logic
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [students, setStudents] = useState([]);
  const [fechaLimite, setFechaLimite] = useState('');
  const [entregasRecibidas, setEntregasRecibidas] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      if (role === 'admin' || role === 'docente') {
        const { data } = await supabase.from('tareas').select('*').is('id_tema', null);
        if (data) setTasks(data);
      }
      
      if (role === 'estudiante') {
        const { data } = await supabase.from('tareas_asignadas')
          .select('*, tareas(*)')
          .eq('id_estudiante', user.id);
        if (data) setAssignedTasks(data);
      }

      if (role === 'docente') {
        const { data: estData } = await supabase.from('perfiles')
          .select('*, roles!inner(nombre_rol)')
          .eq('roles.nombre_rol', 'estudiante');
        if (estData) setStudents(estData);
        
        // Cargar lo que respondieron sus alumnos
        const { data: recibidas, error } = await supabase.from('tareas_asignadas')
          .select('*, tareas(*), perfiles!fk_tareas_perfil_estudiante(*)')
          .eq('id_docente', user.id);
        if (error) console.error("Error al cargar tareas:", error);
        if (recibidas) setEntregasRecibidas(recibidas);
      }

      setLoading(false);
    };

    fetchData();
  }, [role, user]);

  const openAssignModal = (e, tarea) => {
    e.preventDefault();
    setSelectedTask(tarea);
    setShowAssignModal(true);
  };

  const handleAssign = async (studentId) => {
    if (!fechaLimite) {
      alert("Por favor establece una fecha límite para esta tarea.");
      return;
    }
    await supabase.from('tareas_asignadas').insert({
      id_tarea: selectedTask.id,
      id_docente: user.id,
      id_estudiante: studentId,
      fecha_limite: fechaLimite
    });

    await supabase.from('notificaciones').insert({
      id_usuario: studentId,
      titulo: 'Nueva Tarea Asignada',
      mensaje: `El maestro te asignó la tarea: ${selectedTask.instrucciones.substring(0, 20)}. Límite: ${new Date(fechaLimite).toLocaleDateString()}`
    });

    alert("¡Tarea asignada con límite y alumno notificado!");
  };

  const handleDeleteTask = async (e, id) => {
    e.preventDefault();
    if(window.confirm("¿Deseas borrar esta tarea global definitivamente?")) {
      await supabase.from('tareas').delete().eq('id', id);
      setTasks(tasks.filter(t => t.id !== id));
    }
  };

  const handleDeliverTask = async (at) => {
    // Marcar como entregado
    await supabase.from('tareas_asignadas').update({ estado_entrega: 'Entregada' }).eq('id', at.id);
    
    // Notificar al Maestro!
    if (at.id_docente) {
      await supabase.from('notificaciones').insert({
        id_usuario: at.id_docente,
        titulo: 'Tarea Entregada',
        mensaje: `El alumno ${profile.nombre} acaba de entregar la tarea: ${at.tareas?.instrucciones.substring(0,20)}...`
      });
    }

    setAssignedTasks(prev => prev.map(t => t.id === at.id ? { ...t, local_entregada: true } : t));
    alert("¡Tarea enviada al Maestro con éxito!");
  };

  const handleCalificar = async (atId, studentId, taskName) => {
    const calif = prompt("Ingresa la calificación (0-100):");
    if (calif !== null && calif !== '') {
      await supabase.from('tareas_asignadas').update({ calificacion: Number(calif), estado_entrega: 'Calificada' }).eq('id', atId);
      
      await supabase.from('notificaciones').insert({
        id_usuario: studentId,
        titulo: 'Tarea Calificada',
        mensaje: `Tu maestro ha calificado tu tarea "${taskName}" con un: ${calif}/100`
      });
      alert("¡Tarea calificada y alumno notificado!");
      setEntregasRecibidas(entregasRecibidas.map(e => e.id === atId ? { ...e, estado_entrega: 'Calificada', calificacion: calif } : e));
    }
  };

  return (
    <div className="courses-page animation-slide-up">
      <div className="courses-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1>Catálogo de Tareas</h1>
          <p>Gestiona, asigna y realiza entregas de tareas globales.</p>
        </div>
        {role === 'admin' && (
          <Link to="/tareas/nueva" className="btn-primary">Crear nueva tarea</Link>
        )}
      </div>

      {loading ? (
        <div className="loading-state"><Loader2 className="animate-spin text-accent" size={40} /></div>
      ) : role === 'estudiante' ? (
        // Vista Estudiante
        <div className="courses-grid">
          {assignedTasks.length === 0 && <p className="empty-state">No tienes tareas asignadas.</p>}
          {assignedTasks.map(at => (
            <div key={at.id} className="card course-card" style={{ padding: '2rem' }}>
               <FileText size={40} className="text-accent mb-4" />
               <h3>Tarea Asignada</h3>
               <p className="text-muted mt-2">{at.tareas?.instrucciones}</p>
               <p className="text-sm mt-2 font-bold" style={{ color: '#EF4444' }}>Vence: {at.fecha_limite ? new Date(at.fecha_limite).toLocaleDateString() : 'Sin Límite'}</p>
               <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                 <span style={{ fontSize: '0.85rem', background: at.estado_entrega === 'Entregada' ? '#D1FAE5' : at.estado_entrega === 'Calificada' ? '#059669' : '#EEF2FF', padding: '4px 8px', borderRadius: '4px', color: at.estado_entrega === 'Entregada' ? '#059669' : at.estado_entrega === 'Calificada' ? '#FFF' : '#4F46E5', fontWeight: 'bold' }}>
                    Estatus: {at.estado_entrega} {at.estado_entrega === 'Calificada' ? `(${at.calificacion}/100)` : ''}
                 </span>
                 
                 {at.estado_entrega !== 'Calificada' ? (
                   <button className="btn-primary ml-auto" style={{ backgroundColor: at.local_entregada ? '#64748b' : undefined }} onClick={(e) => { e.preventDefault(); handleDeliverTask(at); }}>
                      <CheckCircle size={16} className="mr-2" style={{ display: 'inline-block' }} /> {at.local_entregada ? 'Tarea entregada' : 'Mandar Tarea'}
                   </button>
                 ) : (
                   <span className="ml-auto text-sm text-muted">Revisión Cursada</span>
                 )}
               </div>
            </div>
          ))}
        </div>
      ) : (
        // Vista Admin/Docente
        <div className="courses-grid">
          {tasks.length === 0 && <p className="empty-state">No hay tareas creadas.</p>}
          {tasks.map(t => (
            <div key={t.id} className="card course-card" style={{ padding: '2rem' }}>
               <FileText size={40} className="text-accent mb-4" />
               <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{t.instrucciones.substring(0, 40)}...</h3>
               <p className="text-sm mt-2">Puntos Máximos: {t.puntos_maximos}</p>
               
               <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem', zIndex: 10 }}>
                 {role === 'docente' && (
                   <button className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={(e) => openAssignModal(e, t)}>
                      <Send size={16} style={{ marginRight: '6px' }} /> Asignar Tarea
                   </button>
                 )}
                 {role === 'admin' && (
                   <button className="btn-secondary" style={{ padding: '0.5rem', color: '#ff4d4f', border: '1px solid #ff4d4f' }} onClick={(e) => handleDeleteTask(e, t.id)}>
                      <Trash2 size={16} /> Borrar
                   </button>
                 )}
               </div>
            </div>
          ))}
          
          {/* BANDEJA PARA DOCENTES: Tareas de los alumnos */}
          {role === 'docente' && (
            <div style={{ gridColumn: '1 / -1', marginTop: '3rem' }}>
              <h2 className="mb-4">Entregas de mis Alumnos</h2>
              <div className="courses-grid">
                {entregasRecibidas.length === 0 && <p className="text-muted" style={{ gridColumn: '1 / -1' }}>No has asignado tareas aún o no te han entregado.</p>}
                {entregasRecibidas.map(er => (
                  <div key={er.id} className="card course-card" style={{ padding: '1.5rem', borderLeft: er.estado_entrega === 'Entregada' ? '4px solid #F59E0B' : er.estado_entrega === 'Calificada' ? '4px solid #059669' : '4px solid #E5E7EB' }}>
                    <p style={{ fontWeight: 'bold' }}>Alumno: {er.perfiles?.nombre} {er.perfiles?.apellido}</p>
                    <p className="text-sm text-muted mt-1">{er.tareas?.instrucciones.substring(0, 50)}...</p>
                    <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', background: '#EEF2FF', padding: '4px 8px', borderRadius: '4px' }}>
                         Estado: {er.estado_entrega || 'Pendiente'}
                      </span>
                      {er.estado_entrega !== 'Calificada' ? (
                        <button className="btn-secondary text-sm" onClick={() => handleCalificar(er.id, er.id_estudiante, er.tareas?.instrucciones?.substring(0, 20) || 'Tarea')}>
                           Calificar Alumno
                        </button>
                      ) : (
                        <span className="text-sm font-bold" style={{ color: '#059669' }}>Nota: {er.calificacion}/100</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de Asignación */}
      {showAssignModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: '500px', maxWidth: '90%', padding: '2rem', background: '#fff' }}>
             <h2 className="mb-4">Asignar Tarea a Alumnado</h2>
             
             <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Fijar Fecha Límite de Entrega</label>
                <input 
                  type="datetime-local" 
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #ccc' }} 
                  value={fechaLimite}
                  onChange={(e) => setFechaLimite(e.target.value)}
                />
             </div>

             <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {students.map(st => (
                   <div key={st.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #eee', padding: '1rem', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <img src={st.avatar_url} alt="avt" width="32" height="32" style={{ borderRadius: '50%' }} />
                        <span>{st.nombre} {st.apellido}</span>
                      </div>
                      <button className="btn-secondary text-sm" onClick={() => handleAssign(st.id)}>
                         <Send size={14} style={{ marginRight: '4px' }}/> Asignar
                      </button>
                   </div>
                ))}
             </div>
             <button className="mt-4 text-muted w-100" onClick={() => setShowAssignModal(false)}>Cerrar panel</button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Tasks;
