import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const navigate = useNavigate();

  // Handle setting notifications
  const showNotification = (message, type = 'error') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 5000);
  };

  // Synchronize theme state with HTML tag classes
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Validate session token on startup
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
        } else {
          // Token expired or invalid
          logout();
        }
      } catch (err) {
        console.error('Session validation failed:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [token]);

  const login = (newToken, userData) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
    showNotification('Logged in successfully!', 'success');
    navigate('/');
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    showNotification('Logged out successfully.', 'info');
    navigate('/login');
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  if (loading) {
    return (
      <div className="startup-loader">
        <div className="spinner"></div>
        <p>Initializing ResuScan AI...</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      {notification && (
        <div className={`notification-toast ${notification.type}`}>
          <div className="toast-icon">
            {notification.type === 'success' ? '✓' : notification.type === 'info' ? 'ℹ' : '⚠'}
          </div>
          <div className="toast-content">{notification.message}</div>
          <button className="toast-close" onClick={() => setNotification(null)}>×</button>
        </div>
      )}

      <Routes>
        <Route
          path="/login"
          element={
            token ? (
              <Navigate to="/" replace />
            ) : (
              <Login login={login} theme={theme} toggleTheme={toggleTheme} showNotification={showNotification} />
            )
          }
        />
        <Route
          path="/register"
          element={
            token ? (
              <Navigate to="/" replace />
            ) : (
              <Register login={login} theme={theme} toggleTheme={toggleTheme} showNotification={showNotification} />
            )
          }
        />
        <Route
          path="/"
          element={
            token ? (
              <Dashboard
                user={user}
                token={token}
                logout={logout}
                theme={theme}
                toggleTheme={toggleTheme}
                showNotification={showNotification}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
