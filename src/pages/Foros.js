import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Send, User as UserIcon } from 'lucide-react';
import './Dashboard.css'; // Reusing general card styling

const Comunica = () => {
  const { user, role, profile } = useAuth();
  const [contactos, setContactos] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  // Cargar contactos
  useEffect(() => {
    const fetchContactos = async () => {
      // Alumnos ven maestros, Maestros ven alumnos
      const targetRole = role === 'estudiante' ? 'docente' : (role === 'docente' ? 'estudiante' : null);
      if (targetRole) {
        const { data } = await supabase.from('perfiles')
          .select('*, roles!inner(nombre_rol)')
          .eq('roles.nombre_rol', targetRole);
        if (data) setContactos(data);
      }
      setLoading(false);
    };
    fetchContactos();
  }, [role]);

  // Suscripción y carga de mensajes
  useEffect(() => {
    if (!selectedContact) return;

    const fetchMensajes = async () => {
      const { data } = await supabase.from('mensajes_directos')
        .select('*')
        .or(`and(emisor_id.eq.${user.id},receptor_id.eq.${selectedContact.id}),and(emisor_id.eq.${selectedContact.id},receptor_id.eq.${user.id})`)
        .order('fecha_envio', { ascending: true });
        
      if (data) setMensajes(data);
      scrollToBottom();
    };

    fetchMensajes();

    // Supabase Realtime Subscription para chat en vivo
    const channel = supabase.channel('mensajes_directos')
      .on('postgres_changes', { 
         event: 'INSERT', 
         schema: 'public', 
         table: 'mensajes_directos' 
      }, payload => {
        // Solo agregar a la lista si pertenece al chat actual
        const msg = payload.new;
        if ((msg.emisor_id === user.id && msg.receptor_id === selectedContact.id) ||
            (msg.emisor_id === selectedContact.id && msg.receptor_id === user.id)) {
          setMensajes(prev => [...prev, msg]);
          scrollToBottom();
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedContact, user.id]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const enviarMensaje = async (e) => {
    e.preventDefault();
    if (!nuevoMensaje.trim() || !selectedContact) return;

    await supabase.from('mensajes_directos').insert({
      emisor_id: user.id,
      receptor_id: selectedContact.id,
      mensaje: nuevoMensaje
    });

    // Enviar notificación de nuevo mensaje si deseamos
    await supabase.from('notificaciones').insert({
      id_usuario: selectedContact.id,
      titulo: `Nuevo mensaje de ${profile?.nombre}`,
      mensaje: `💬 ${nuevoMensaje.substring(0, 30)}...`
    });

    setNuevoMensaje('');
  };

  if (loading) return <div>Cargando contactos...</div>;

  return (
    <div className="animation-slide-up" style={{ height: 'calc(100vh - 120px)', display: 'flex', gap: '1rem', padding: '1rem' }}>
      
      {/* Panel Izquierdo: Contactos */}
      <div className="card" style={{ flex: '0 0 300px', display: 'flex', flexDirection: 'column', backgroundColor: '#fff', border: '1px solid #e5e7eb' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid #e5e7eb' }}>
          <h2 style={{ fontSize: '1.2rem', color: '#1e293b' }}>Directorio</h2>
          <p className="text-sm text-muted">Selecciona un {role === 'estudiante' ? 'maestro' : 'alumno'} para chatear.</p>
        </div>
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {contactos.length === 0 && <p style={{ padding: '1.5rem' }}>No hay contactos disponibles.</p>}
          {contactos.map(c => (
            <div 
              key={c.id} 
              onClick={() => setSelectedContact(c)}
              style={{ 
                padding: '1rem 1.5rem', 
                borderBottom: '1px solid #f1f5f9', 
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                backgroundColor: selectedContact?.id === c.id ? '#F8FAFC' : 'transparent',
                borderLeft: selectedContact?.id === c.id ? '4px solid #4F46E5' : '4px solid transparent'
              }}
              className="hover-trigger"
            >
              <img src={c.avatar_url} alt="avt" width="40" height="40" style={{ borderRadius: '50%' }} />
              <div>
                <p style={{ fontWeight: 600, color: '#0f172a' }}>{c.nombre} {c.apellido}</p>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>{c.roles?.nombre_rol}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Panel Derecho: Chatbox */}
      <div className="card" style={{ flex: 1, backgroundColor: '#fff', display: 'flex', flexDirection: 'column', border: '1px solid #e5e7eb' }}>
        {selectedContact ? (
          <>
            {/* Cabecera del Chat */}
            <div style={{ padding: '1.5rem', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <img src={selectedContact.avatar_url} alt="avt" width="40" height="40" style={{ borderRadius: '50%' }} />
              <div>
                <h3 style={{ margin: 0 }}>{selectedContact.nombre} {selectedContact.apellido}</h3>
                <span className="text-sm" style={{ color: '#10B981' }}>En línea (Simulado)</span>
              </div>
            </div>

            {/* Historial de Mensajes */}
            <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', backgroundColor: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {mensajes.length === 0 && (
                <div style={{ textAlign: 'center', margin: 'auto', color: '#94a3b8' }}>
                  <UserIcon size={48} style={{ margin: '0 auto 1rem auto', opacity: 0.5 }} />
                  <p>Inicia la conversación con {selectedContact.nombre}</p>
                </div>
              )}
              {mensajes.map(m => {
                const soyMio = m.emisor_id === user.id;
                return (
                  <div key={m.id} style={{ alignSelf: soyMio ? 'flex-end' : 'flex-start', maxWidth: '70%' }}>
                    <div style={{ 
                      backgroundColor: soyMio ? '#4F46E5' : '#fff', 
                      color: soyMio ? '#fff' : '#1e293b', 
                      padding: '0.8rem 1.2rem', 
                      borderRadius: '16px',
                      borderBottomRightRadius: soyMio ? '4px' : '16px',
                      borderBottomLeftRadius: soyMio ? '16px' : '4px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}>
                      <p style={{ margin: 0 }}>{m.mensaje}</p>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'block', marginTop: '4px', textAlign: soyMio ? 'right' : 'left' }}>
                      {new Date(m.fecha_envio).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input de Mensaje */}
            <div style={{ padding: '1rem', borderTop: '1px solid #e5e7eb', backgroundColor: '#fff' }}>
              <form onSubmit={enviarMensaje} style={{ display: 'flex', gap: '1rem' }}>
                <input 
                  type="text" 
                  value={nuevoMensaje}
                  onChange={(e) => setNuevoMensaje(e.target.value)}
                  placeholder="Escribe tu mensaje aquí..."
                  style={{ flex: 1, padding: '0.8rem 1rem', borderRadius: '24px', border: '1px solid #cbd5e1', outline: 'none' }}
                />
                <button type="submit" className="btn-primary" style={{ borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }} disabled={!nuevoMensaje.trim()}>
                  <Send size={20} style={{ marginLeft: '2px' }} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: '#94a3b8' }}>
            <MessageEmptyState />
            <p className="mt-4">Selecciona un chat en el panel izquierdo para comenzar.</p>
          </div>
        )}
      </div>
    </div>
  );
};

const MessageEmptyState = () => (
  <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.3">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
  </svg>
);

export default Comunica;
