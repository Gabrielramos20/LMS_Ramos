import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Video, Mic, MicOff, VideoOff, Users, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';

const Videoconferencia = () => {
  const { user, profile } = useAuth();
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);

  useEffect(() => {
    // Start camera when component mounts
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: true, 
          audio: true 
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Error al acceder a la cámara: ", err);
        alert("Para simular la videoconferencia debes dar permisos de cámara y micrófono.");
      }
    };
    
    startCamera();

    // Cleanup when component unmounts
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const toggleCamera = () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setCameraOn(videoTrack.enabled);
      }
    }
  };

  const toggleMic = () => {
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMicOn(audioTrack.enabled);
      }
    }
  };

  const handleInvite = async () => {
    // Simulamos la invitación notificando a los estudiantes
    const { data: estData } = await supabase.from('perfiles')
      .select('id, roles!inner(nombre_rol)')
      .eq('roles.nombre_rol', 'estudiante');
      
    if (estData && estData.length > 0) {
      const notifications = estData.map(est => ({
        id_usuario: est.id,
        titulo: '¡Clase en Vivo Iniciada!',
        mensaje: `El profesor ${profile?.nombre} ha iniciado una nueva videoconferencia. ¡Únete pronto!`
      }));
      
      await supabase.from('notificaciones').insert(notifications);
      alert("Se enviaron las invitaciones a todos los alumnos exitosamente.");
    } else {
      alert("No se encontraron alumnos para invitar.");
    }
  };

  return (
    <div className="animation-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem', height: '100%', minHeight: '80vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Sala de Videoconferencia</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Imparte clases en vivo simuladas.</p>
        </div>
        <button 
          className="btn-primary" 
          onClick={handleInvite}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#10b981' }}
        >
          <UserPlus size={18} />
          Invitar Alumnos
        </button>
      </div>

      <div style={{ flex: 1, backgroundColor: '#1e293b', borderRadius: '16px', overflow: 'hidden', position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
        
        {/* Etiqueta flotante */}
        <div style={{ position: 'absolute', top: '20px', left: '20px', backgroundColor: 'rgba(0,0,0,0.6)', color: 'white', padding: '0.5rem 1rem', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '0.5rem', zIndex: 10 }}>
          <div style={{ width: '10px', height: '10px', backgroundColor: '#ef4444', borderRadius: '50%', animation: 'pulse 2s infinite' }}></div>
          EN VIVO
        </div>
        
        {/* Video Principal */}
        <video 
          ref={videoRef}
          autoPlay 
          playsInline 
          muted 
          style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
        ></video>
        
        {!cameraOn && (
          <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'white' }}>
            <img src={profile?.avatar_url} alt="You" style={{ width: '100px', height: '100px', borderRadius: '50%', border: '4px solid #64748b' }} />
            <h3 style={{ marginTop: '1rem' }}>{profile?.nombre} {profile?.apellido}</h3>
            <p>La cámara está apagada</p>
          </div>
        )}

        {/* Controles de Llamada Inferiores */}
        <div style={{ position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '1rem', backgroundColor: 'rgba(15, 23, 42, 0.8)', padding: '1rem 2rem', borderRadius: '40px', backdropFilter: 'blur(10px)', zIndex: 10 }}>
          <button 
            onClick={toggleMic}
            style={{ width: '50px', height: '50px', borderRadius: '50%', border: 'none', backgroundColor: micOn ? '#334155' : '#ef4444', color: 'white', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'all 0.2s' }}
          >
            {micOn ? <Mic size={24} /> : <MicOff size={24} />}
          </button>
          
          <button 
            onClick={toggleCamera}
            style={{ width: '50px', height: '50px', borderRadius: '50%', border: 'none', backgroundColor: cameraOn ? '#334155' : '#ef4444', color: 'white', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'all 0.2s' }}
          >
            {cameraOn ? <Video size={24} /> : <VideoOff size={24} />}
          </button>
          
          <button 
            style={{ width: '50px', height: '50px', borderRadius: '50%', border: 'none', backgroundColor: '#334155', color: 'white', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
            title="Participantes"
          >
            <Users size={24} />
          </button>
          
          <button 
            style={{ height: '50px', borderRadius: '25px', padding: '0 2rem', border: 'none', backgroundColor: '#ef4444', color: 'white', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold' }}
            onClick={() => window.history.back()}
          >
            Colgar
          </button>
        </div>

      </div>
    </div>
  );
};

export default Videoconferencia;
