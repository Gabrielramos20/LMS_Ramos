import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { FileText, Send, Loader2, Sparkles } from 'lucide-react';
import './Courses.css';

const BANCO_DE_PREGUNTAS = {
  Matemáticas: [
    "¿Cuál es el resultado de 5 + 7?",
    "¿Cuál es el teorema de Pitágoras?",
    "¿Qué es una ecuación lineal?",
    "¿Cómo calculas el área de un círculo?",
    "¿Cuál es la raíz cuadrada de 144?",
    "¿Qué es una fracción impropia?",
    "¿Cuál es la fórmula para la circunferencia de un círculo?",
    "¿Qué son los números primos?",
    "¿Qué es el mínimo común múltiplo (MCM)?",
    "¿Cómo resuelves 2x + 4 = 10?",
    "Define qué es un polígono regular.",
    "¿Qué es un número racional?",
    "Explica la diferencia entre moda, mediana y media.",
    "¿Cuál es el volumen de un cubo de lado 3?",
    "¿Qué indica la pendiente de una recta?"
  ],
  Historia: [
    "¿En qué año comenzó la Segunda Guerra Mundial?",
    "¿Quién descubrió América?",
    "¿Qué civilización construyó las pirámides de Giza?",
    "¿Quién fue el primer presidente de los Estados Unidos?",
    "¿Cuál fue la causa principal de la Revolución Francesa?",
    "¿En qué año cayó el Imperio Romano de Occidente?",
    "Menciona dos líderes de la Revolución Mexicana.",
    "¿Qué fue la Guerra Fría?",
    "¿Quién pintó la Mona Lisa?",
    "¿Cuál fue el evento que desencadenó la Primera Guerra Mundial?",
    "¿Qué tratado de paz dio fin a la Primera Guerra Mundial?",
    "¿Qué fue la civilización Maya?",
    "Menciona quién escribió 'Don Quijote de la Mancha'.",
    "¿En qué periodo ocurrió el Renacimiento?",
    "¿Quién fue Nelson Mandela?"
  ],
  Biología: [
    "¿Cuál es la función vital de la mitocondria?",
    "¿Qué significa el término ADN?",
    "¿Cómo ocurre la fotosíntesis?",
    "¿Qué es la selección natural?",
    "Nombra los cinco reinos de los seres vivos.",
    "¿Qué es la mitosis?",
    "¿Cuál es el órgano más grande del cuerpo humano?",
    "¿Cuál es el componente principal de las células vegetales que las diferencia de las animales?",
    "¿Qué es la homeostasis?",
    "¿Qué tipo de gas absorben las plantas durante la fotosíntesis?",
    "¿Qué es un ecosistema?",
    "Nombra tres tipos de tejidos en los seres humanos.",
    "¿Qué descubrió Gregor Mendel?",
    "¿Cuál es la diferencia entre un virus y una bacteria?",
    "¿Qué es una red trófica?"
  ],
  Programación: [
    "¿Qué es una variable?",
    "¿Cuál es la diferencia entre let, const y var en JavaScript?",
    "¿Qué es el DOM en desarrollo web?",
    "Menciona una estructura de control de flujo.",
    "¿Qué significa CSS?",
    "¿Cuál es la función principal de HTML?",
    "¿Qué es un arreglo (array)?",
    "¿Para qué sirve el comando 'git commit'?",
    "¿Qué es una API?",
    "¿Qué significa el estado HTTP 404?",
    "¿Qué es la programación orientada a objetos (POO)?",
    "¿Qué función cumple una base de datos relacional?",
    "Explica brevemente qué es el polimorfismo.",
    "¿Para qué sirve un bucle 'for'?",
    "¿Qué es una promesa (Promise) en JavaScript?"
  ]
};

const getRandomQuestions = (topic, count = 10) => {
  const allQs = BANCO_DE_PREGUNTAS[topic];
  if (!allQs) return [];
  const shuffled = [...allQs].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

const Cuestionario = () => {
  const { user } = useAuth();
  const [tema, setTema] = useState('');
  const [preguntas, setPreguntas] = useState([]);
  const [loadingGeneracion, setLoadingGeneracion] = useState(false);
  const [estudiantes, setEstudiantes] = useState([]);
  const [idEstudiante, setIdEstudiante] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  const [loadingAsignacion, setLoadingAsignacion] = useState(false);

  useEffect(() => {
    const fetchStudents = async () => {
      const { data: estData } = await supabase.from('perfiles')
        .select('*, roles!inner(nombre_rol)')
        .eq('roles.nombre_rol', 'estudiante');
      if (estData) setEstudiantes(estData);
    };
    fetchStudents();
  }, []);

  const handleGenerar = (e) => {
    e.preventDefault();
    if (!tema) {
      alert("Por favor selecciona un tema primero.");
      return;
    }
    setLoadingGeneracion(true);
    // Simula una pequeña demora de carga para dar sensación de "procesamiento"
    setTimeout(() => {
      const qs = getRandomQuestions(tema);
      setPreguntas(qs);
      setLoadingGeneracion(false);
    }, 800);
  };

  const handleAsignar = async (e) => {
    e.preventDefault();
    if (preguntas.length === 0) {
      alert("Genera el cuestionario primero.");
      return;
    }
    if (!idEstudiante) {
      alert("Por favor selecciona un alumno.");
      return;
    }
    if (!fechaLimite) {
      alert("Por favor establece una fecha límite.");
      return;
    }

    setLoadingAsignacion(true);

    // 1. Formateamos las preguntas como instrucciones de la Tarea
    const instrucciones = `Cuestionario Automático de ${tema}:\n\n` + preguntas.map((p, i) => `${i + 1}. ${p}`).join('\n\n');

    // 2. Creamos la Tarea en el banco
    const { data: tareaData, error: tareaError } = await supabase.from('tareas').insert([{
      instrucciones: instrucciones,
      puntos_maximos: 100,
      id_tema: null
    }]).select().single();

    if (tareaError) {
      alert("Error al crear la tarea: " + tareaError.message);
      setLoadingAsignacion(false);
      return;
    }

    // 3. Asignamos la tarea al estudiante
    const { error: asignacionError } = await supabase.from('tareas_asignadas').insert([{
      id_tarea: tareaData.id,
      id_docente: user.id,
      id_estudiante: idEstudiante,
      fecha_limite: fechaLimite
    }]);

    if (asignacionError) {
      alert("Error al asignar la tarea: " + asignacionError.message);
      setLoadingAsignacion(false);
      return;
    }

    // 4. Notificamos al estudiante
    await supabase.from('notificaciones').insert([{
      id_usuario: idEstudiante,
      titulo: 'Nuevo Cuestionario Asignado',
      mensaje: `El maestro te asignó un cuestionario de ${tema}. Límite: ${new Date(fechaLimite).toLocaleDateString()}`
    }]);

    setLoadingAsignacion(false);
    alert("¡Cuestionario autogenerado asignado con éxito al estudiante!");
    
    // Resetear form para otra asignación si quiere
    setPreguntas([]);
    setIdEstudiante('');
    setFechaLimite('');
    setTema('');
  };

  return (
    <div className="courses-page animation-slide-up" style={{ padding: '2rem' }}>
      <div className="courses-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1>Generador de Cuestionarios</h1>
          <p>Genera 10 preguntas automáticas de un tema específico y asígnalas como tarea.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        {/* Panel de Generación */}
        <div className="card" style={{ padding: '2rem', background: '#fff' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: '#4F46E5' }}>
             <Sparkles size={24} /> Configurar Tema
          </h2>
          <form onSubmit={handleGenerar} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Selecciona el Tema del Cuestionario</label>
              <select 
                value={tema} 
                onChange={(e) => setTema(e.target.value)} 
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc' }}
                required
              >
                <option value="">-- Elige un tema --</option>
                <option value="Matemáticas">Matemáticas</option>
                <option value="Historia">Historia</option>
                <option value="Biología">Biología</option>
                <option value="Programación">Programación</option>
              </select>
            </div>
            <button type="submit" className="btn-primary" disabled={loadingGeneracion}>
              {loadingGeneracion ? <><Loader2 className="animate-spin" size={16} style={{ marginRight: '6px' }} /> Generando...</> : "Generar Cuestionario al Azar (10 Preguntas)"}
            </button>
          </form>

          {preguntas.length > 0 && (
             <div style={{ marginTop: '2rem', background: '#F8FAFC', padding: '1.5rem', borderRadius: '8px', borderLeft: '4px solid #4F46E5' }}>
                <h3 className="mb-3">Previsualización de Preguntas</h3>
                <ul style={{ paddingLeft: '1.2rem', margin: 0, fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                   {preguntas.map((p, idx) => (
                      <li key={idx}>{p}</li>
                   ))}
                </ul>
             </div>
          )}
        </div>

        {/* Panel de Asignación */}
        <div className="card" style={{ padding: '2rem', background: '#fff' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: '#4F46E5' }}>
             <Send size={24} /> Asignar a Alumno
          </h2>
          <form onSubmit={handleAsignar} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Seleccionar Alumno</label>
              <select 
                value={idEstudiante} 
                onChange={(e) => setIdEstudiante(e.target.value)} 
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc' }}
                required
              >
                <option value="">-- Selecciona Estudiante --</option>
                {estudiantes.map(est => (
                  <option key={est.id} value={est.id}>{est.nombre} {est.apellido}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Fecha Límite</label>
              <input 
                type="datetime-local" 
                value={fechaLimite} 
                onChange={(e) => setFechaLimite(e.target.value)} 
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc' }}
                required
              />
            </div>

            <button type="submit" className="btn-primary" style={{ backgroundColor: '#10B981' }} disabled={loadingAsignacion || preguntas.length === 0}>
               {loadingAsignacion ? <><Loader2 className="animate-spin" size={16} style={{ marginRight: '6px' }} /> Asignando...</> : "Mandar como Tarea al Alumno"}
            </button>
            {preguntas.length === 0 && <p className="text-sm text-muted mt-2" style={{ textAlign: 'center' }}>Debes generar el cuestionario antes de poder asignarlo.</p>}
          </form>
        </div>
      </div>
    </div>
  );
};

export default Cuestionario;
