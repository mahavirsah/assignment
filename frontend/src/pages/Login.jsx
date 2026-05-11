import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Zap } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('username', email);
      formData.append('password', password);
      
      const res = await api.post('/auth/login', formData);
      localStorage.setItem('token', res.data.access_token);
      
      const payload = JSON.parse(atob(res.data.access_token.split('.')[1]));
      localStorage.setItem('role', payload.role);
      localStorage.setItem('userId', payload.sub);
      
      navigate('/candidates');
    } catch (err) {
      showToast('Login failed. Check credentials.', 'error');
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!', 'success');
  };

  return (
    <div className="overlay">
      {toast && (
        <div className="toast-container">
          <div className="toast" style={{ borderLeftColor: toast.type === 'error' ? 'var(--error)' : 'var(--success)' }}>
            <span>{toast.msg}</span>
          </div>
        </div>
      )}
      <div className="auth-card">
        <div className="logo" style={{ justifyContent: 'center' }}>
          <Zap size={32} color="#38bdf8" />
          <span>TechKraft</span>
        </div>
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Recruitment Portal</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem' }}>Advanced Candidate Assessment Engine</p>
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
          </div>
          <button type="submit" className="btn-primary">Sign In</button>
        </form>

        <div className="seed-helper">
          <button className="btn-mini" onClick={async () => {
            try {
              await api.post('/seed');
              showToast('System seeded successfully!', 'success');
            } catch (err) {
              showToast('Seeding failed.', 'error');
            }
          }}>Seed System (First Time?)</button>
        </div>

        <div className="sample-credentials">
          <p>Sample Credentials (Click to Copy):</p>
          <div className="cred-grid">
            <div className="cred-item" onClick={() => handleCopy('admin@techkraft.com')} title="Click to copy email">
              <span>Admin</span>
              <code>admin@techkraft.com</code>
            </div>
            <div className="cred-item" onClick={() => handleCopy('reviewer@techkraft.com')} title="Click to copy email">
              <span>Reviewer</span>
              <code>reviewer@techkraft.com</code>
            </div>
            <div className="cred-item password" onClick={() => handleCopy('admin123')} title="Click to copy password">
              <span>Password</span>
              <code>admin123 / reviewer123</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
