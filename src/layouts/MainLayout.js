import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { 
  BookOpen, 
  LayoutDashboard, 
  MessageSquare, 
  ClipboardCheck, 
  FileText,
  Settings, 
  LogOut,
  Menu,
  X,
  Bell,
  Video,
  Music,
  Moon,
  Sun
} from 'lucide-react';
import './MainLayout.css';

const MainLayout = () => {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.body.setAttribute('data-theme', 'dark');
    } else {
      document.body.removeAttribute('data-theme');
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: role === 'admin' ? 'Gestor de Cursos' : 'Cursos', path: '/cursos', icon: <BookOpen size={20} /> },
    { name: role === 'admin' ? 'Gestor de Tareas' : 'Tareas', path: '/tareas', icon: <FileText size={20} /> },
    { name: 'Comunicación', path: '/foros', icon: <MessageSquare size={20} /> },
  ];

  if (role === 'docente' || role === 'admin') {
    menuItems.push({ name: 'Videoconferencia', path: '/videoconferencia', icon: <Video size={20} /> });
    menuItems.push({ name: 'Cuestionario', path: '/cuestionario', icon: <FileText size={20} /> });
  }

  if (role === 'estudiante') {
    menuItems.push({ name: 'Mis Calificaciones', path: '/calificaciones', icon: <ClipboardCheck size={20} /> });
  }

  // Música para todos
  menuItems.push({ name: 'Música', path: '/musica', icon: <Music size={20} /> });

  const isActive = (path) => location.pathname.startsWith(path) ? 'active' : '';

  return (
    <div className="app-container">
      {/* Mobile Header */}
      <div className="mobile-header">
        <div className="logo-section">
          <BookOpen className="text-accent" />
          <span className="logo-text">LMS Ramos</span>
        </div>
        <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="logo-section">
            <BookOpen className="text-accent" />
            <span className="logo-text">LMS Ramos</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map(item => (
            <Link 
              key={item.path} 
              to={item.path} 
              className={`nav-item ${isActive(item.path)}`}
              onClick={() => setSidebarOpen(false)}
            >
              {item.icon}
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile-widget">
            <img 
              src={profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} 
              alt="Avatar" 
              className="avatar" 
            />
            <div className="user-info">
              <span className="user-name">{profile?.nombre} {profile?.apellido}</span>
              <span className="user-role">{role || 'Usuario'}</span>
            </div>
          </div>
          <button className="nav-item logout-btn" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="page-header">
          <div className="header-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button className="icon-btn" onClick={toggleDarkMode} title="Modo Oscuro">
               {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button className="icon-btn" onClick={() => alert('Bandeja de notificaciones en el Dashboard')} style={{ position: 'relative' }}>
              <Bell size={20} />
              {role === 'estudiante' && <span style={{ position: 'absolute', top: 0, right: 0, width: '8px', height: '8px', background: 'red', borderRadius: '50%' }}></span>}
            </button>
            <Link to="/configuracion" className="icon-btn">
              <Settings size={20} />
            </Link>
          </div>
        </header>

        <div className="content-area">
          <Outlet />
        </div>
      </main>

      {/* Reproductor Global Persistente */}
      <audio id="global-music-player" loop />
    </div>
  );
};

export default MainLayout;
