import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Search, Loader2, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './Courses.css';

const Courses = () => {
  const { user, role } = useAuth();
  const [courses, setCourses] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal para Docente
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [fechaLimite, setFechaLimite] = useState('');
  
  // Entregas de cursos para calificar
  const [entregasRecibidas, setEntregasRecibidas] = useState([]);
  
  // Inscripciones del estudiante actual (para saber si el curso está asignado)
  const [misInscripciones, setMisInscripciones] = useState([]);

  useEffect(() => {
    const fetchCourses = async () => {
      const { data, error } = await supabase
        .from('cursos')
        .select(`
          id, titulo, descripcion, imagen_portada, estado,
          categorias (nombre_categoria),
          perfiles (nombre, apellido)
        `)
        .eq('estado', 'activo');

      if (!error && data) setCourses(data);

      if (role === 'docente') {
        const { data: estData } = await supabase.from('perfiles')
          .select('*, roles!inner(nombre_rol)')
          .eq('roles.nombre_rol', 'estudiante');
        if (estData) setStudents(estData);
        
        // Fetch Completed courses by students (progreso_total = 100)
        // We fetch ALL students who completed a course assigned
        const { data: recibidas, error: err } = await supabase.from('inscripciones')
          .select('*, cursos(*), perfiles!fk_insc_perfil_estudiante(*)')
          .gte('progreso_total', 100);
        if (err) console.error("Error al cargar cursos terminados:", err);
        if (recibidas) setEntregasRecibidas(recibidas);
      }

      if (role === 'estudiante') {
        const { data: insc } = await supabase.from('inscripciones').select('*').eq('id_estudiante', user.id);
        if (insc) setMisInscripciones(insc);
      }

      setLoading(false);
    };

    fetchCourses();
  }, [role]);

  const getFallbackImage = (course) => {
    const defaultImg = 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=600&q=80';
    if (!course) return defaultImg;
    const catName = course.categorias?.nombre_categoria || '';
    const titleName = course.titulo || '';
    const cleanName = `${catName} ${titleName}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    
    if (cleanName.includes('tecnologia') || cleanName.includes('programacion') || cleanName.includes('software') || cleanName.includes('informatica') || cleanName.includes('web')) {
      return 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=600&q=80';
    }
    if (cleanName.includes('matematica') || cleanName.includes('calculo') || cleanName.includes('algebra') || cleanName.includes('geometria') || cleanName.includes('fisica')) {
      return 'https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=600&q=80';
    }
    if (cleanName.includes('ciencia') || cleanName.includes('quimica') || cleanName.includes('biologia') || cleanName.includes('laboratorio')) {
      return 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=600&q=80';
    }
    if (cleanName.includes('arte') || cleanName.includes('diseno') || cleanName.includes('diseño') || cleanName.includes('dibujo') || cleanName.includes('pintura') || cleanName.includes('creatividad')) {
      return 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=600&q=80';
    }
    if (cleanName.includes('idioma') || cleanName.includes('ingles') || cleanName.includes('frances') || cleanName.includes('espanol') || cleanName.includes('lenguaje')) {
      return 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=600&q=80';
    }
    if (cleanName.includes('historia') || cleanName.includes('geografia') || cleanName.includes('sociales') || cleanName.includes('filosofia')) {
      return 'https://images.unsplash.com/photo-1461360228754-6e81c478b882?auto=format&fit=crop&w=600&q=80';
    }
    if (cleanName.includes('musica') || cleanName.includes('canto') || cleanName.includes('guitarra') || cleanName.includes('piano') || cleanName.includes('instrumento')) {
      return 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=600&q=80';
    }
    if (cleanName.includes('negocio') || cleanName.includes('emprendimiento') || cleanName.includes('finanzas') || cleanName.includes('economia') || cleanName.includes('marketing')) {
      return 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80';
    }
    if (cleanName.includes('deporte') || cleanName.includes('educacion fisica') || cleanName.includes('salud') || cleanName.includes('entrenamiento')) {
      return 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=600&q=80';
    }
    
    return defaultImg;
  };

  const filteredCourses = courses.filter(c => 
    c.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (c.categorias?.nombre_categoria || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openAssignModal = (e, course) => {
    e.preventDefault();
    setSelectedCourse(course);
    setShowAssignModal(true);
  };

  const handleAssignCourse = async (studentId) => {
    if (!fechaLimite) {
      alert("Por favor establece una fecha límite de entrega para este curso.");
      return;
    }
    await supabase.from('inscripciones').upsert({ 
      id_estudiante: studentId, 
      id_curso: selectedCourse.id, 
      fecha_limite: fechaLimite 
    });
    await supabase.from('notificaciones').insert({
      id_usuario: studentId,
      titulo: 'Nuevo Curso Asignado (Con Fecha Límite)',
      mensaje: `Tu maestro te asignó el curso: ${selectedCourse.titulo}. Límite: ${new Date(fechaLimite).toLocaleDateString()}`
    });
    alert("¡Curso asignado exitosamente con límite de entrega y alumno notificado!");
  };

  const handleDeleteCourse = async (e, courseId) => {
    e.preventDefault();
    if(window.confirm("¿Seguro que deseas eliminar el curso y borrarlo de todos lados?")) {
      await supabase.from('cursos').delete().eq('id', courseId);
      setCourses(courses.filter(c => c.id !== courseId));
    }
  };

  const handleCalificarCurso = async (inscripcionId, studentId, courseName) => {
    const calif = prompt("Ingresa la calificación final del curso (0-100):");
    if (calif !== null && calif !== '') {
      await supabase.from('inscripciones').update({ calificacion: Number(calif) }).eq('id', inscripcionId);
      
      await supabase.from('notificaciones').insert({
        id_usuario: studentId,
        titulo: 'Curso Calificado',
        mensaje: `Tu maestro emitió la nota final para tu curso "${courseName}" con un: ${calif}/100`
      });
      alert("¡Curso calificado y alumno notificado!");
      setEntregasRecibidas(entregasRecibidas.map(e => e.id === inscripcionId ? { ...e, calificacion: calif } : e));
    }
  };

  const handleMandarCurso = async (e, inscripcionId, tituloCurso) => {
    e.preventDefault();
    await supabase.from('inscripciones').update({ progreso_total: 100 }).eq('id', inscripcionId);
    
    // Notificar al maestro general (si requerimos maestro especifico tendríamos que añadir id_docente a inscripciones)
    const { data: profes } = await supabase.from('perfiles').select('id, roles!inner(nombre_rol)').eq('roles.nombre_rol', 'docente');
    if (profes && profes.length > 0) {
      await supabase.from('notificaciones').insert({
         id_usuario: profes[0].id,
         titulo: 'Curso Terminado (Simulado)',
         mensaje: `El alumno acaba de mandar el curso "${tituloCurso}" simulando que ya lo terminó.`
      });
    }
    
    alert("¡Curso enviado y maestro notificado exitosamente!");
    setMisInscripciones(prev => prev.map(ins => ins.id === inscripcionId ? { ...ins, local_entregada: true } : ins));
  };

  return (
    <div className="courses-page animation-slide-up">
      <div className="courses-header">
        <div>
          <h1>Catálogo de Cursos</h1>
          <p>Explora y descubre nuevas oportunidades de aprendizaje.</p>
        </div>
        {role === 'admin' && (
          <Link to="/cursos/nuevo" className="btn-primary">Crear nuevo curso</Link>
        )}
      </div>

      <div className="search-bar">
        <Search className="search-icon" />
        <input 
          type="text" 
          placeholder="Buscar por nombre, categoría..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="loading-state">
          <Loader2 className="animate-spin text-accent" size={40} />
          <p>Cargando cursos...</p>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="empty-state">
          <h3>No se encontraron cursos</h3>
          <p>Intenta con otros términos de búsqueda o crear uno nuevo.</p>
        </div>
      ) : (
        <div className="courses-grid">
          {filteredCourses.map(course => (
            <Link key={course.id} to={`/cursos/${course.id}`} className="course-card card">
              <div 
                className="course-image"
                style={{ 
                  backgroundImage: `url(${course.imagen_portada || getFallbackImage(course)})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <span className="course-category badge">
                  {course.categorias?.nombre_categoria || 'General'}
                </span>
              </div>
              <div className="course-content">
                <h3 className="course-title">{course.titulo}</h3>
                <p className="course-author text-muted mt-2">
                  Por {course.perfiles?.nombre || 'Administrador'} {course.perfiles?.apellido || ''}
                </p>
                <p className="course-description text-sm mt-3">
                  {course.descripcion ? course.descripcion.substring(0, 100) + '...' : 'Realiza este curso de ' + course.titulo + ', para conocer, adquirir conocimientos previos.'}
                </p>

                {/* BOTONES DIRECTOS (Maestro / Admin / Estudiante) */}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', zIndex: 10 }}>
                  {role === 'docente' && (
                    <button className="btn-primary" onClick={(e) => openAssignModal(e, course)} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', fontSize: '0.85rem' }}>
                      <Send size={16} style={{ marginRight: '6px' }} /> Asignar Alumno
                    </button>
                  )}
                  {role === 'admin' && (
                    <button className="btn-secondary" onClick={(e) => handleDeleteCourse(e, course.id)} style={{ padding: '0.5rem', color: '#ff4d4f', border: '1px solid #ff4d4f' }} title="Borrar Curso">
                      <Trash2 size={16} /> Borrar
                    </button>
                  )}
                  {role === 'estudiante' && misInscripciones.find(ins => ins.id_curso === course.id) && (
                    <button 
                      className="btn-primary" 
                      onClick={(e) => {
                        const miInsc = misInscripciones.find(ins => ins.id_curso === course.id);
                        handleMandarCurso(e, miInsc.id, course.titulo);
                      }} 
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', fontSize: '0.85rem', backgroundColor: misInscripciones.find(ins => ins.id_curso === course.id).local_entregada ? '#64748b' : '#10b981', color: '#fff' }}
                      title="Volver a Mandar/Confirmar completado (simulado)"
                    >
                      <Send size={16} style={{ marginRight: '6px' }} /> 
                      {misInscripciones.find(ins => ins.id_curso === course.id).local_entregada ? 'Curso entregado' : 'Entregar Curso'}
                    </button>
                  )}
                </div>
              </div>
            </Link>
          ))}
          
          {/* BANDEJA PARA DOCENTES: CURSOS TERMINADOS DE LOS ALUMNOS */}
          {role === 'docente' && (
            <div style={{ gridColumn: '1 / -1', marginTop: '3rem' }}>
              <h2 className="mb-4">Cursos Terminados por Alumnos</h2>
              <div className="courses-grid">
                {entregasRecibidas.length === 0 && <p className="text-muted" style={{ gridColumn: '1 / -1' }}>Aún ningún alumno ha completado sus cursos.</p>}
                {entregasRecibidas.map(er => (
                  <div key={er.id} className="card course-card" style={{ padding: '1.5rem', borderLeft: er.calificacion ? '4px solid #059669' : '4px solid #F59E0B' }}>
                    <p style={{ fontWeight: 'bold' }}>Alumno: {er.perfiles?.nombre} {er.perfiles?.apellido}</p>
                    <p className="text-sm text-muted mt-1">{er.cursos?.titulo}</p>
                    <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', background: '#EEF2FF', padding: '4px 8px', borderRadius: '4px' }}>
                         Estado: Completado (100%)
                      </span>
                      {!er.calificacion ? (
                        <button className="btn-secondary text-sm" onClick={() => handleCalificarCurso(er.id, er.id_estudiante, er.cursos?.titulo)}>
                           Calificar Final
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

      {/* Modal de Asignación Docente */}
      {showAssignModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: '500px', maxWidth: '90%', padding: '2rem', background: '#fff' }}>
             {selectedCourse && (
                <div style={{ marginBottom: '1.5rem', borderRadius: '8px', overflow: 'hidden', height: '120px', backgroundImage: `url(${selectedCourse.imagen_portada || getFallbackImage(selectedCourse)})`, backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' }}>
                   <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', background: 'linear-gradient(transparent, rgba(0,0,0,0.8))', padding: '2rem 1rem 0.5rem', color: 'white' }}>
                      <h2 style={{ margin: 0, fontSize: '1.2rem', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>Asignar: {selectedCourse.titulo}</h2>
                   </div>
                </div>
             )}
             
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
                        <span style={{ color: '#000' }}>{st.nombre} {st.apellido}</span>
                      </div>
                      <button className="btn-secondary text-sm" onClick={() => handleAssignCourse(st.id)}>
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

export default Courses;
