import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Search, User, LogOut, ChevronLeft, ChevronRight, Zap } from 'lucide-react';

const CandidateList = () => {
  const [candidates, setCandidates] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const navigate = useNavigate();
  const role = localStorage.getItem('role');

  const fetchCandidates = async () => {
    try {
      const res = await api.get('/candidates/', {
        params: {
          keyword: search,
          status: status,
          offset: page * 20,
          limit: 20
        }
      });
      setCandidates(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCandidates();
  }, [search, status, page]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo">
          <Zap size={24} color="#38bdf8" />
          <span>TechKraft</span>
        </div>
        <nav>
          <a href="#" className="active">Assessments</a>
          <a href="#" style={{ marginTop: 'auto' }} onClick={handleLogout}><LogOut size={18} /> Logout</a>
        </nav>
      </aside>

      <main className="main-content">
        <header>
          <div className="search-bar">
            <Search size={18} />
            <input 
              type="text" 
              placeholder="Search..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="user-profile">
            <div className={`role-badge role-${role}`}>{role}</div>
            <div className="avatar">{localStorage.getItem('userId')?.charAt(0).toUpperCase() || 'U'}</div>
          </div>
        </header>

        <section className="dashboard-header">
          <h1>Assessments</h1>
          <div className="filters">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Status</option>
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </section>

        <div className="candidate-grid">
          {candidates.map(c => (
            <div key={c.id} className="candidate-card" onClick={() => navigate(`/candidates/${c.id}`)}>
              <span className={`status-badge status-${c.status}`}>{c.status}</span>
              <h3 style={{ marginTop: '0.5rem' }}>{c.name}</h3>
              <span className="role-text">{c.role_applied}</span>
              <div className="skills-list">
                {c.skills.map(s => <span key={s} className="skill-tag">{s}</span>)}
              </div>
            </div>
          ))}
        </div>

        <div className="pagination">
          <button disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft /></button>
          <span>Page {page + 1}</span>
          <button disabled={candidates.length < 20} onClick={() => setPage(page + 1)}><ChevronRight /></button>
        </div>
      </main>
    </div>
  );
};

export default CandidateList;
