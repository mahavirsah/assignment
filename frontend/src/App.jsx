import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import CandidateList from './pages/CandidateList';
import CandidateDetail from './pages/CandidateDetail';
import './App.css';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? <>{children}</> : <Navigate to="/login" />;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route 
          path="/candidates" 
          element={
            <PrivateRoute>
              <CandidateList />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/candidates/:id" 
          element={
            <PrivateRoute>
              <CandidateDetail />
            </PrivateRoute>
          } 
        />
        <Route path="/" element={<Navigate to="/candidates" />} />
      </Routes>
    </Router>
  );
}

export default App;
