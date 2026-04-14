import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import './App.css';

import AuthLayout from './layouts/AuthLayout';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import CourseCreate from './pages/CourseCreate';
import CourseDetail from './pages/CourseDetail';
import Foros from './pages/Foros';
import Calificaciones from './pages/Calificaciones';
import Tasks from './pages/Tasks';
import TaskCreate from './pages/TaskCreate';
import Cuestionario from './pages/Cuestionario';
import Videoconferencia from './pages/Videoconferencia';
import Musica from './pages/Musica';

const Settings = () => <div><h2>Configuración</h2></div>;

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, role, loading } = useAuth();
  
  if (loading) return <div>Cargando sesión protegida...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to="/dashboard" replace />;
  
  return children;
};

// Redirect route based on authentication
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) return <div>Verificando estado...</div>;
  if (user) return <Navigate to="/dashboard" replace />;
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Auth Routes */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          </Route>
          
          {/* Protected Main Routes */}
          <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="cursos" element={<Courses />} />
            <Route path="cursos/nuevo" element={<ProtectedRoute allowedRoles={['admin']}><CourseCreate /></ProtectedRoute>} />
            <Route path="cursos/:id" element={<CourseDetail />} />
            <Route path="foros" element={<Foros />} />
            <Route path="calificaciones" element={<Calificaciones />} />
            <Route path="tareas" element={<Tasks />} />
            <Route path="tareas/nueva" element={<ProtectedRoute allowedRoles={['admin']}><TaskCreate /></ProtectedRoute>} />
            <Route path="cuestionario" element={<ProtectedRoute allowedRoles={['docente', 'admin']}><Cuestionario /></ProtectedRoute>} />
            <Route path="videoconferencia" element={<ProtectedRoute allowedRoles={['docente', 'admin']}><Videoconferencia /></ProtectedRoute>} />
            <Route path="musica" element={<Musica />} />
            <Route path="configuracion" element={<Settings />} />
          </Route>
          
          {/* Catch all */}
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
