import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { Sparkles, Shield, ChevronLeft } from 'lucide-react';

const CandidateDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [category, setCategory] = useState('');
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState('');

  const fetchDetail = async () => {
    try {
      const res = await api.get(`/candidates/${id}`);
      setCandidate(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDetail();
    
    // SSE for updates
    const token = localStorage.getItem('token');
    const es = new EventSource(`http://localhost:8000/candidates/${id}/stream?token=${token}`);
    
    es.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.new_score) {
        setCandidate(prev => prev ? {
          ...prev,
          scores: [data.new_score, ...prev.scores]
        } : null);
      }
    };

    return () => es.close();
  }, [id]);

  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSubmitScore = async (e) => {
    e.preventDefault();
    if (rating === 0) return showToast('Please select a rating', 'error');
    try {
      await api.post(`/candidates/${id}/scores`, {
        category,
        score: rating,
        note
      });
      setCategory('');
      setRating(0);
      setNote('');
      showToast('Score submitted!', 'success');
      fetchDetail();
    } catch (err) {
      showToast('Submission failed.', 'error');
    }
  };

  const handleGenerateSummary = async () => {
    setLoadingSummary(true);
    try {
      const res = await api.post(`/candidates/${id}/summary`);
      setCandidate(prev => prev ? { ...prev, ai_summary: res.data.summary } : null);
    } finally {
      setLoadingSummary(false);
    }
  };

  if (!candidate) return <div className="loading">Loading...</div>;

  return (
    <div className="main-content">
      {toast && (
        <div className="toast-container">
          <div className="toast" style={{ borderLeftColor: toast.type === 'error' ? 'var(--error)' : 'var(--success)' }}>
            <span>{toast.msg}</span>
          </div>
        </div>
      )}
      <header>
        <button className="btn-secondary" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={() => navigate(-1)}><ChevronLeft size={16}/> Back to List</button>
        <div className="user-profile">
          <div className="avatar">AD</div>
        </div>
      </header>

      <div className="dashboard-header">
        <h1>{candidate.name}</h1>
        <span className="role-text" style={{ fontSize: '1.2rem' }}>{candidate.role_applied}</span>
      </div>

      <div className="detail-grid">
        <div className="candidate-info-panel">
          <div className="panel" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>Profile Information</h3>
            <div className="card-info" style={{ display: 'grid', gap: '1rem' }}>
              <p><strong style={{ color: 'var(--text-muted)' }}>Email:</strong> {candidate.email}</p>
              <p><strong style={{ color: 'var(--text-muted)' }}>Status:</strong> <span className={`status-badge status-${candidate.status}`}>{candidate.status}</span></p>
              <div className="skills-list">
                {candidate.skills.map(s => <span key={s} className="skill-tag">{s}</span>)}
              </div>
            </div>
          </div>

          {candidate.internal_notes && (
            <div className="admin-only-box">
              <h3><Shield size={16}/> Admin Notes</h3>
              <p>{candidate.internal_notes}</p>
            </div>
          )}

          <div className="ai-summary-box">
            <h3><Sparkles size={16}/> AI Analysis</h3>
            <div className="summary-text">
              {loadingSummary ? 'Simulating async LLM call (2s)...' : candidate.ai_summary}
            </div>
            <button className="btn-mini" onClick={handleGenerateSummary} disabled={loadingSummary}>
              {loadingSummary ? 'Generating...' : 'Regenerate'}
            </button>
          </div>
        </div>

        <div className="scoring-panel panel">
          <h3 style={{ marginBottom: '1.5rem' }}>Submit Evaluation</h3>
          <form onSubmit={handleSubmitScore}>
            <div className="form-group">
              <label>Category</label>
              <input value={category} onChange={e => setCategory(e.target.value)} required placeholder="Technical, Culture, etc." />
            </div>
            <div className="form-group">
              <label>Score (1-5)</label>
              <div className="star-rating-react">
                {[5,4,3,2,1].map(num => (
                  <span key={num} onClick={() => setRating(num)} style={{ color: rating >= num ? '#f59e0b' : '#94a3b8', cursor: 'pointer', fontSize: '1.5rem' }}>★</span>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={note} onChange={e => setNote(e.target.value)} rows={3} />
            </div>
            <button type="submit" className="btn-primary">Submit Score</button>
          </form>

          <div className="past-scores">
            <h4>History</h4>
            <ul>
              {candidate.scores.map(s => (
                <li key={s.id} className="score-item">
                  <strong>{s.category}: {s.score}/5</strong>
                  <p>{s.note}</p>
                  <div className="meta">By Reviewer #{s.reviewer_id}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateDetail;
