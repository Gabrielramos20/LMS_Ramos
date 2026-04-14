import React, { useState, useEffect } from 'react';
import { Play, Pause, SkipForward, SkipBack, Music as MusicIcon, Upload } from 'lucide-react';

const Musica = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSong, setCurrentSong] = useState(null);
  
  useEffect(() => {
    // Sincronizar estado con el reproductor global al montar
    const player = document.getElementById('global-music-player');
    if (player) {
      setIsPlaying(!player.paused && player.src !== '');
      if (player.src && player.src !== window.location.href) {
        // Tratar de recuperar nombre si ya había
        setCurrentSong({ name: 'Música en reproducción', url: player.src });
      }
    }
  }, []);
  
  // Archivo demo que el usuario puede reproducir enseguida
  const defaultTrack = "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3";

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setCurrentSong({ name: file.name, url: url });
      
      const player = document.getElementById('global-music-player');
      if (player) {
        player.pause();
        player.src = url;
        player.play();
        setIsPlaying(true);
      }
    }
  };

  const playDefault = () => {
    setCurrentSong({ name: "Lofi Study Flow (Demo)", url: defaultTrack });
    const player = document.getElementById('global-music-player');
    if (player) {
      player.src = defaultTrack;
      player.play().catch(e => console.log('Auto-play prevent:', e));
      setIsPlaying(true);
    }
  };

  const togglePlay = () => {
    if (!currentSong) return;
    
    const player = document.getElementById('global-music-player');
    if (player) {
      if (isPlaying) {
        player.pause();
      } else {
        player.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className="animation-slide-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1>Tu Música</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Escucha música mientras estudias o trabajas en la plataforma.</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem' }}>
        
        {/* Reproductor Principal */}
        <div className="glass-panel" style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', padding: '3rem', alignItems: 'center', backgroundImage: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)', color: 'white', borderRadius: '24px' }}>
          
          <div style={{ width: '180px', height: '180px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.2)', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '2rem', boxShadow: '0 10px 25px rgba(0,0,0,0.3)', animation: isPlaying ? 'spin 10s linear infinite' : 'none' }}>
             <MusicIcon size={80} color="white" />
          </div>

          <h2 style={{ marginBottom: '0.5rem', textAlign: 'center' }}>
            {currentSong ? currentSong.name : "Ninguna canción seleccionada"}
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', marginBottom: '2rem' }}>Reproductor Global en Segundo Plano</p>

          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <button style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', opacity: 0.8 }} title="Anterior">
               <SkipBack size={32} />
            </button>
            
            <button 
              onClick={togglePlay}
              style={{ width: '64px', height: '64px', borderRadius: '50%', border: 'none', backgroundColor: 'white', color: '#4f46e5', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}
            >
              {isPlaying ? <Pause size={32} style={{ fill: '#4f46e5' }} /> : <Play size={32} style={{ fill: '#4f46e5', transform: 'translateX(2px)' }} />}
            </button>
            
            <button style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', opacity: 0.8 }} title="Siguiente">
               <SkipForward size={32} />
            </button>
          </div>

        </div>

        {/* Panel de control local */}
        <div className="card" style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '2rem' }}>
          <h3>Control de Pistas</h3>
          
          <div style={{ padding: '1.5rem', backgroundColor: '#f8f9fa', borderRadius: '12px', border: '1px dashed #ced4da', textAlign: 'center' }}>
            <MusicIcon size={32} color="#adb5bd" style={{ marginBottom: '1rem' }} />
            <h4 className="mb-2">Escuchar un Lofi para estudiar</h4>
            <button className="btn-primary w-100" onClick={playDefault}>
               Cargar Demo
            </button>
          </div>

          <div style={{ padding: '1.5rem', backgroundColor: '#f8f9fa', borderRadius: '12px', border: '1px dashed #ced4da', textAlign: 'center' }}>
            <Upload size={32} color="#adb5bd" style={{ marginBottom: '1rem' }} />
            <h4 className="mb-2">Subir Música (Local)</h4>
            <p className="text-sm text-muted mb-3">Sube tu propio archivo .mp3 desde tu PC y reprodúcelo.</p>
            <label className="btn-secondary w-100" style={{ cursor: 'pointer', display: 'inline-block', textAlign: 'center' }}>
              <input type="file" accept="audio/*" style={{ display: 'none' }} onChange={handleFileUpload} />
              Seleccionar Archivo
            </label>
          </div>

        </div>

      </div>

      <style>
        {`
          @keyframes spin {
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default Musica;
