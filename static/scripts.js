const API_BASE = '/candidates';
const AUTH_BASE = '/auth';

// Auth State
let token = localStorage.getItem('token');
let userRole = localStorage.getItem('role');
let eventSource = null;

// DOM Elements
const appContainer = document.getElementById('appContainer');
const loginScreen = document.getElementById('loginScreen');
const registerScreen = document.getElementById('registerScreen');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const logoutBtn = document.getElementById('logoutBtn');

const candidateGrid = document.getElementById('candidateGrid');
const assessmentModal = document.getElementById('assessmentModal');
const closeModal = document.querySelector('.close-modal');
const scoreForm = document.getElementById('scoreForm');
const aiSummaryContent = document.getElementById('aiSummaryContent');
const regenerateSummaryBtn = document.getElementById('regenerateSummary');
const seedBtn = document.getElementById('seedBtn');
const searchInput = document.getElementById('candidateSearch');
const statusFilter = document.getElementById('statusFilter');

let currentCandidateId = null;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    if (token) {
        showApp();
    }
});

// Auth Logic
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);

    const res = await fetch(`${AUTH_BASE}/login`, {
        method: 'POST',
        body: formData
    });

    if (res.ok) {
        const data = await res.json();
        token = data.access_token;
        localStorage.setItem('token', token);
        
        // Decode role from token (simplified for demo)
        const payload = JSON.parse(atob(token.split('.')[1]));
        userRole = payload.role;
        localStorage.setItem('role', userRole);
        
        showApp();
    } else {
        alert('Login failed');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;

    const res = await fetch(`${AUTH_BASE}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });

    if (res.ok) {
        alert('Registered successfully! Please login.');
        showLoginScreen();
    }
}

function showApp() {
    loginScreen.style.display = 'none';
    registerScreen.style.display = 'none';
    appContainer.style.display = 'flex';
    
    document.getElementById('userRoleBadge').innerText = userRole;
    document.getElementById('userRoleBadge').className = `role-badge role-${userRole}`;
    document.getElementById('userInitial').innerText = userRole[0].toUpperCase();
    
    fetchCandidates();
}

function showLoginScreen() {
    loginScreen.style.display = 'flex';
    registerScreen.style.display = 'none';
    appContainer.style.display = 'none';
}

logoutBtn.onclick = () => {
    localStorage.clear();
    location.reload();
};

document.getElementById('showRegister').onclick = () => {
    loginScreen.style.display = 'none';
    registerScreen.style.display = 'flex';
};

document.getElementById('showLogin').onclick = showLoginScreen;
loginForm.onsubmit = handleLogin;
registerForm.onsubmit = handleRegister;

// Candidate Logic
async function fetchCandidates() {
    const params = new URLSearchParams();
    if (searchInput.value) params.append('keyword', searchInput.value);
    if (statusFilter.value) params.append('status', statusFilter.value);

    const res = await fetch(`${API_BASE}/?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (res.status === 401) {
        logoutBtn.click();
        return;
    }
    
    const candidates = await res.json();
    renderCandidates(candidates);
}

function renderCandidates(candidates) {
    candidateGrid.innerHTML = '';
    candidates.forEach(c => {
        const card = document.createElement('div');
        card.className = 'candidate-card';
        card.innerHTML = `
            <span class="status-badge status-${c.status}">${c.status}</span>
            <h3>${c.name}</h3>
            <span class="role">${c.role_applied}</span>
            <div class="skills-list">
                ${c.skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}
            </div>
        `;
        card.onclick = () => openAssessment(c.id);
        candidateGrid.appendChild(card);
    });
    lucide.createIcons();
}

async function openAssessment(id) {
    currentCandidateId = id;
    const res = await fetch(`${API_BASE}/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();

    document.getElementById('modalCandidateName').innerText = data.name;
    document.getElementById('candidateDetails').innerHTML = `
        <p><strong>Email:</strong> ${data.email}</p>
        <p><strong>Role:</strong> ${data.role_applied}</p>
        <p><strong>Status:</strong> ${data.status}</p>
    `;
    
    // RBAC: Show admin notes
    const adminNotesBox = document.getElementById('adminNotesSection');
    if (data.internal_notes) {
        adminNotesBox.style.display = 'block';
        document.getElementById('adminNotesContent').innerText = data.internal_notes;
    } else {
        adminNotesBox.style.display = 'none';
    }

    aiSummaryContent.innerText = data.ai_summary || "No summary available.";
    renderScores(data.scores);
    
    assessmentModal.style.display = 'flex';
    
    // Setup SSE for real-time updates
    setupSSE(id);
}

function renderScores(scores) {
    const scoresList = document.getElementById('scoresList');
    scoresList.innerHTML = scores.map(s => `
        <li class="score-item">
            <strong>${s.category}: ${s.score}/5</strong>
            <p>${s.note || ''}</p>
            <div class="meta">By User #${s.reviewer_id} | ${new Date(s.created_at).toLocaleDateString()}</div>
        </li>
    `).join('');
}

function setupSSE(candidateId) {
    if (eventSource) eventSource.close();
    
    // Note: EventSource doesn't support headers natively, so we usually pass token in query param
    // or use a polyfill. For simplicity, we'll skip token in SSE for this demo or handle it via URL.
    eventSource = new EventSource(`${API_BASE}/${candidateId}/stream?token=${token}`);
    
    eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.new_score) {
            // Append new score if not already there
            const scoresList = document.getElementById('scoresList');
            const scoreHtml = `
                <li class="score-item" style="border-left-color: var(--warning); animation: pulse 2s infinite;">
                    <strong>${data.new_score.category}: ${data.new_score.score}/5 (NEW)</strong>
                    <p>${data.new_score.note || ''}</p>
                    <div class="meta">Just updated...</div>
                </li>
            `;
            scoresList.insertAdjacentHTML('afterbegin', scoreHtml);
        }
    };
}

closeModal.onclick = () => {
    assessmentModal.style.display = 'none';
    if (eventSource) eventSource.close();
};

scoreForm.onsubmit = async (e) => {
    e.preventDefault();
    const rating = document.querySelector('input[name="rating"]:checked')?.value;
    if (!rating) return alert("Select a rating");

    const payload = {
        category: document.getElementById('scoreCategory').value,
        score: parseInt(rating),
        note: document.getElementById('scoreNote').value
    };

    const res = await fetch(`${API_BASE}/${currentCandidateId}/scores`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (res.ok) {
        scoreForm.reset();
        // The SSE will update the list if we were listening, but for immediate feedback:
        // openAssessment(currentCandidateId); 
    }
};

regenerateSummaryBtn.onclick = async () => {
    aiSummaryContent.innerText = 'Analyzing with AI... (Simulating 2s delay)';
    const res = await fetch(`${API_BASE}/${currentCandidateId}/summary`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    aiSummaryContent.innerText = data.summary;
};

seedBtn.onclick = async () => {
    await fetch('/seed', { method: 'POST' });
    alert('System seeded. Default Admin: admin@techkraft.com / admin123');
    fetchCandidates();
};

searchInput.oninput = fetchCandidates;
statusFilter.onchange = fetchCandidates;
