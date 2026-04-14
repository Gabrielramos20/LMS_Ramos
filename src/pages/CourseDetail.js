import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { PlayCircle, FileText, CheckCircle, PenTool, ChevronRight, Lock } from 'lucide-react';
import './CourseDetail.css';

const CourseDetail = () => {
  const { id } = useParams();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  
  const [course, setCourse] = useState(null);
  const [unidades, setUnidades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false);
  const [progresoTotal, setProgresoTotal] = useState(0);

  // Assignment Modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    const fetchCourseData = async () => {
      // Fetch curso
      const { data: cData } = await supabase.from('cursos').select('*, perfiles!cursos_id_autor_fkey(*)').eq('id', id).single();
      if (cData) setCourse(cData);

      // Verify Enrollment
      if (role === 'estudiante') {
        const { data: eData } = await supabase.from('inscripciones')
          .select('*').eq('id_curso', id).eq('id_estudiante', user.id).maybeSingle();
        if (eData) {
           setEnrolled(true);
        }
      } else {
        setEnrolled(true); // Docente/Admin can always view
      }

      // Fetch Unidades and logic
      const { data: uData } = await supabase.from('unidades')
        .select(`*, temas(*, recursos_multimedia(*), tareas(*)), examenes(*)`)
        .eq('id_curso', id)
        .order('orden', { ascending: true });
        
      if (uData) setUnidades(uData);

      // Si es docente, cargar alumnos para asignar
      if (role === 'docente') {
        const { data: estData } = await supabase.from('perfiles')
          .select('*, roles!inner(nombre_rol)')
          .eq('roles.nombre_rol', 'estudiante');
        if (estData) setStudents(estData);
      }

      setLoading(false);
    };
    fetchCourseData();
  }, [id, user, role]);

  const handleEnroll = async () => {
    await supabase.from('inscripciones').upsert({ id_estudiante: user.id, id_curso: id });
    setEnrolled(true);
  };

  const handleAssignCourse = async (studentId) => {
    // 1. Inscribir al alumno
    await supabase.from('inscripciones').upsert({ id_estudiante: studentId, id_curso: id });
    
    // 2. Mandar Notificacion
    await supabase.from('notificaciones').insert({
      id_usuario: studentId,
      titulo: 'Nuevo Curso Asignado',
      mensaje: `Tu maestro te ha asignado el curso: ${course.titulo}`
    });
    alert("¡Curso asignado y Alumno notificado exitosamente!");
  };

  if (loading) return <div>Cargando aula virtual...</div>;
  if (!course) return <div>Curso no encontrado.</div>;

  return (
    <div className="course-detail-container animation-slide-up">
      <div className="course-banner glass-panel" style={{ backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.8), rgba(15, 23, 42, 0.9)), url(${course.imagen_portada})` }}>
        <div className="banner-content">
          <h1>{course.titulo}</h1>
          <p>{course.descripcion}</p>
          <div className="banner-meta">
            <span>Docente: {course.perfiles?.nombre} {course.perfiles?.apellido}</span>
          </div>
          {!enrolled && role === 'estudiante' && (
            <button className="btn-primary mt-4" onClick={handleEnroll}>Inscribirme (Modo Libre)</button>
          )}
          {enrolled && role === 'estudiante' && (
               <button className="btn-primary mt-4" style={{ backgroundColor: progresoTotal >= 100 ? '#64748b' : '#059669' }} onClick={async () => {
                await supabase.from('inscripciones').update({ progreso_total: 100 }).eq('id_estudiante', user.id).eq('id_curso', id);
                setProgresoTotal(100);
                const { data: profes } = await supabase.from('perfiles').select('id, roles!inner(nombre_rol)').eq('roles.nombre_rol', 'docente');
                if (profes && profes.length > 0) {
                  await supabase.from('notificaciones').insert({
                    id_usuario: profes[0].id,
                    titulo: 'Curso Terminado (Simulado)',
                    mensaje: `El alumno acaba de mandar el curso "${course.titulo}" simulando que ya lo terminó.`
                  });
                }
                alert("¡Has mandado este curso simulando que ya lo terminaste y se envió la notificación al profesor!");
             }}>
                <CheckCircle size={16} style={{ display: 'inline-block', marginRight: '6px' }} />
                {progresoTotal >= 100 ? 'Curso entregado' : 'Entregar Curso'}
             </button>
          )}
          {role === 'docente' && (
            <button className="btn-secondary mt-4" style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'white' }} onClick={() => setShowAssignModal(true)}>Asignar curso a estudiantes</button>
          )}
          {role === 'admin' && (
            <button className="btn-secondary mt-4" style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'white' }} onClick={() => alert("Simulación: Creador de nuevas unidades y temas.")}>Añadir Unidades al Curso</button>
          )}
        </div>
      </div>

      <div className="course-content-grid">
        <div className="modules-list">
          <h2 className="mb-4">Contenido del Curso</h2>
          {!enrolled && role === 'estudiante' ? (
            <div className="locked-state">
              <Lock size={48} />
              <p>Inscríbete para acceder a los temas, tareas y evaluaciones.</p>
            </div>
          ) : unidades.length === 0 ? (
            <p>No se han publicado módulos aún.</p>
          ) : (
            unidades.map(unidad => (
              <div key={unidad.id} className="card module-card">
                <h3>Unidad {unidad.orden}: {unidad.titulo}</h3>
                
                <div className="topics-list">
                  {unidad.temas?.map(tema => (
                    <div key={tema.id} className="topic-item">
                      <div className="topic-header">
                        <FileText size={18} className="text-accent" />
                        <span>{tema.titulo}</span>
                      </div>
                      
                      {/* Recursos - Module 3 */}
                      <div className="resources-list">
                        {tema.recursos_multimedia?.map(rec => (
                          <a key={rec.id} href={rec.url_archivo} target="_blank" rel="noreferrer" className="resource-link">
                            <PlayCircle size={14} /> {rec.nombre_archivo}
                          </a>
                        ))}
                      </div>

                      {/* Tareas - Module 4 */}
                      {tema.tareas?.map(tarea => (
                        <div key={tarea.id} className="task-banner">
                          <span>Tarea: {tarea.instrucciones?.substring(0,20)}...</span>
                          
                          {role === 'estudiante' && (
                            <button className="btn-secondary text-sm" onClick={() => alert("Pronto: Subir archivo para entrega de tarea.")}>
                              Entregar Tarea
                            </button>
                          )}
                          {role === 'docente' && (
                            <button className="btn-secondary text-sm" onClick={() => alert("Simulación: Ver entregas y asentar calificaciones de alumnos.")}>
                              Calificar Entregas
                            </button>
                          )}
                          {role === 'admin' && (
                            <button className="btn-secondary text-sm" onClick={() => alert("Simulación: Modificar rúbricas o parámetros de la tarea.")}>
                              Editar Tarea
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                  
                  {/* Evaluaciones - Module 5 */}
                  {unidad.examenes?.map(examen => (
                     <div key={examen.id} className="quiz-banner">
                       <PenTool size={18} />
                       <span>Examen: {examen.titulo}</span>
                       <button className="btn-primary text-sm" onClick={() => alert("Pronto: Tomar Examen")}>
                         Comenzar
                       </button>
                     </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
        
        <div className="course-sidebar">
           <div className="card text-center p-4">
             <h3>Progreso</h3>
             <div className="progress-circle placeholder-progress">0%</div>
             <p className="text-sm mt-2 text-muted">Avanza en los temas para subir de nivel.</p>
           </div>
        </div>
      </div>

      {/* Modal de Asignación Docente */}
      {showAssignModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: '500px', maxWidth: '90%', padding: '2rem', background: '#fff' }}>
             {course && (
                <div style={{ marginBottom: '1.5rem', borderRadius: '8px', overflow: 'hidden', height: '120px', backgroundImage: `url(${course.imagen_portada})`, backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' }}>
                   <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', background: 'linear-gradient(transparent, rgba(0,0,0,0.8))', padding: '2rem 1rem 0.5rem', color: 'white' }}>
                      <h2 style={{ margin: 0, fontSize: '1.2rem', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>Asignar: {course.titulo}</h2>
                   </div>
                </div>
             )}
             <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {students.map(st => (
                   <div key={st.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #eee', padding: '1rem', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <img src={st.avatar_url} alt="avt" width="32" height="32" style={{ borderRadius: '50%' }} />
                        <span style={{ color: '#000' }}>{st.nombre} {st.apellido}</span>
                      </div>
                      <button className="btn-secondary text-sm" onClick={() => handleAssignCourse(st.id)}>
                         Asignar Curso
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

export default CourseDetail;
