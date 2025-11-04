import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import Login from './pages/Login';
import Register from './pages/Register';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import { User } from './types';
import { checkAuth } from './services/api';
import './App.css';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);

  

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setLoading(true);
      const { isAuthenticated, user: userData } = await checkAuth();
      
      if (isAuthenticated && userData) {
        setUser({ ...userData, profileCompleted: false });
        initializeSocket(userData.id);
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  const initializeSocket = (userId: string) => {
    const newSocket = io('http://localhost:5000', {
      transports: ['websocket'],
      upgrade: true,
      forceNew: false,
      timeout: 10000
    });
    
    newSocket.on('connect', () => {
      console.log('✅ Socket connected:', newSocket.id);
      newSocket.emit('join-room', userId);
    });
    
    newSocket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
    });
    
    newSocket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error);
    });
    
    setSocket(newSocket);
  };

  const handleLogin = (userData: User, token: string) => {
    setUser(userData);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    initializeSocket(userData.id);
  };

  const handleLogout = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  // Show loading while checking authentication
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        flexDirection: 'column',
        gap: '1rem'
      }}>
        <div>Loading Healthcare Platform...</div>
        <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
          Checking authentication...
        </div>
      </div>
    );
  }

  return (
    <Router future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <div className="app">
        <Routes>
          <Route 
            path="/login" 
            element={
              user ? 
                <Navigate to={user.role === 'patient' ? '/patient' : '/doctor'} replace /> : 
                <Login onLogin={handleLogin} />
            } 
          />
          <Route 
            path="/register" 
            element={
              user ? 
                <Navigate to={user.role === 'patient' ? '/patient' : '/doctor'} replace /> : 
                <Register onRegister={handleLogin} />
            } 
          />
          <Route 
            path="/patient/*" 
            element={
              user && user.role === 'patient' ? 
                <PatientDashboard user={user} socket={socket} onLogout={handleLogout} /> : 
                <Navigate to="/login" replace />
            } 
          />
          <Route 
            path="/doctor/*" 
            element={
              user && user.role === 'doctor' ? 
                <DoctorDashboard user={user} socket={socket} onLogout={handleLogout} /> : 
                <Navigate to="/login" replace />
            } 
          />
          <Route 
            path="/" 
            element={
              <Navigate to={user ? (user.role === 'patient' ? '/patient' : '/doctor') : '/login'} replace />
            } 
          />
        </Routes>
      </div>
    </Router>
  );
};



export default App;