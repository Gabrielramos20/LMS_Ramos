import React from 'react';
import { Outlet } from 'react-router-dom';
import './AuthLayout.css';

const AuthLayout = () => {
  return (
    <div className="auth-container">
      <div className="auth-card glass-panel">
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
