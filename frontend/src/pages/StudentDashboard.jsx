import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');

    const handleJoin = (e) => {
        e.preventDefault();
        if (!code.trim()) { setError('Please enter a quiz code.'); return; }
        navigate(`/student/quiz/${code.trim().toUpperCase()}`);
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', boxSizing: 'border-box' }}>
            <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <span style={{ color: '#94a3b8' }}>👤 {user?.username}</span>
                <button id="logout-btn" onClick={logout} style={{ width: 'auto', padding: '0.5rem 1rem', background: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444', color: '#f87171' }}>Logout</button>
            </div>

            <div className="card" style={{ maxWidth: '480px', width: '100%' }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📝</div>
                    <h2 style={{ margin: 0, background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Join a Quiz
                    </h2>
                    <p style={{ color: '#64748b', margin: '0.5rem 0 0' }}>Enter the quiz code provided by your teacher</p>
                </div>

                {error && (
                    <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', borderRadius: '0.5rem', padding: '0.75rem', marginBottom: '1rem', color: '#f87171', fontSize: '0.875rem' }}>{error}</div>
                )}

                <form onSubmit={handleJoin}>
                    <label style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Quiz Code</label>
                    <input
                        id="quiz-code-input"
                        type="text"
                        value={code}
                        onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
                        placeholder="e.g. AB12CD34"
                        style={{ textAlign: 'center', letterSpacing: '0.15em', fontSize: '1.25rem', fontWeight: '600' }}
                        maxLength={8}
                    />
                    <button id="join-btn" type="submit">🚀 Join Quiz</button>
                </form>

                <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '0.5rem' }}>
                    <h4 style={{ color: '#fcd34d', margin: '0 0 0.5rem', fontSize: '0.875rem' }}>⚠️ Before You Start</h4>
                    <ul style={{ color: '#94a3b8', fontSize: '0.8rem', paddingLeft: '1.25rem', margin: 0 }}>
                        <li>The quiz will open in fullscreen mode</li>
                        <li>Exiting fullscreen will be flagged as a violation</li>
                        <li>Switching tabs or minimizing the window is monitored</li>
                        <li>Exceeding max violations may auto-submit your quiz</li>
                    </ul>
                </div>
            </div>
        </div>
    );
}
