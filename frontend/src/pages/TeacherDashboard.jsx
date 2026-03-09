import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TeacherDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedQuizId, setExpandedQuizId] = useState(null);
    const [attemptStats, setAttemptStats] = useState({}); // { [quizId]: [] }
    const [statsLoading, setStatsLoading] = useState({});
    const [copiedQuizId, setCopiedQuizId] = useState(null);
    const [editingQuiz, setEditingQuiz] = useState(null); // { id, title, duration, maxViolations, fullscreenRequired, showResults, maxAttempts }

    useEffect(() => {
        api.get('/quizzes/teacher')
            .then(res => setQuizzes(res.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const toggleStats = async (quizId) => {
        if (expandedQuizId === quizId) {
            setExpandedQuizId(null);
            return;
        }
        setExpandedQuizId(quizId);
        if (!attemptStats[quizId]) {
            setStatsLoading(prev => ({ ...prev, [quizId]: true }));
            try {
                const res = await api.get(`/attempts/quiz/${quizId}/stats`);
                setAttemptStats(prev => ({ ...prev, [quizId]: res.data }));
            } catch (e) {
                setAttemptStats(prev => ({ ...prev, [quizId]: [] }));
            } finally {
                setStatsLoading(prev => ({ ...prev, [quizId]: false }));
            }
        }
    };

    const handleCopy = (code, id) => {
        navigator.clipboard.writeText(code).then(() => {
            setCopiedQuizId(id);
            setTimeout(() => setCopiedQuizId(null), 2000);
        });
    };

    const handleDelete = async (quizId) => {
        if (!window.confirm('Are you sure you want to delete this quiz? All student attempts and results will be permanently removed.')) return;
        try {
            await api.delete(`/quizzes/${quizId}`);
            setQuizzes(quizzes.filter(q => q.id !== quizId));
        } catch (e) {
            alert('Failed to delete quiz. Please try again.');
        }
    };

    const statusColor = (status) => {
        if (status === 'SUBMITTED') return { bg: 'rgba(16,185,129,0.08)', color: '#4ade80', border: 'rgba(16,185,129,0.2)' };
        if (status === 'DISQUALIFIED') return { bg: 'rgba(239,68,68,0.08)', color: '#f87171', border: 'rgba(239,68,68,0.2)' };
        return { bg: 'rgba(245,158,11,0.08)', color: '#fcd34d', border: 'rgba(245,158,11,0.2)' };
    };

    const downloadExcel = async (quizId, title) => {
        try {
            const response = await api.get(`/quizzes/${quizId}/export`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${title.replace(/\s+/g, '_')}_Report.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (e) {
            console.error('Download failed', e);
            alert('Failed to download Excel report.');
        }
    };

    const handleUpdateQuiz = async (e) => {
        e.preventDefault();
        try {
            const res = await api.put(`/quizzes/${editingQuiz.id}`, editingQuiz);
            setQuizzes(quizzes.map(q => q.id === editingQuiz.id ? res.data : q));
            setEditingQuiz(null);
        } catch (err) {
            alert('Failed to update quiz. Please try again.');
        }
    };

    return (
        <div style={{ minHeight: '100vh', padding: '2rem', boxSizing: 'border-box', maxWidth: '1000px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1 style={{ margin: 0, background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Teacher Dashboard
                    </h1>
                    <p style={{ color: '#64748b', margin: '0.25rem 0 0' }}>Welcome, {user?.username}</p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button id="create-quiz-btn" onClick={() => navigate('/teacher/create-quiz')} style={{ width: 'auto', padding: '0.5rem 1.25rem' }}>
                        + Create Quiz
                    </button>
                    <button id="logout-btn" onClick={logout} style={{ width: 'auto', padding: '0.5rem 1rem', background: 'transparent', border: '1px solid #475569', color: '#94a3b8' }}>
                        Logout
                    </button>
                </div>
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', color: '#64748b', padding: '3rem' }}>Loading quizzes...</div>
            ) : quizzes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '0.75rem' }}>
                    <div style={{ fontSize: '3rem' }}>📝</div>
                    <p style={{ color: '#94a3b8' }}>No quizzes yet. Create your first quiz!</p>
                </div>
            ) : (
                quizzes.map(quiz => {
                    const stats = attemptStats[quiz.id] || [];
                    const submitted = stats.filter(a => a.status === 'SUBMITTED').length;
                    const disqualified = stats.filter(a => a.status === 'DISQUALIFIED').length;
                    const ongoing = stats.filter(a => a.status === 'ONGOING').length;
                    const isExpanded = expandedQuizId === quiz.id;

                    return (
                        <div key={quiz.id} style={{ background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '1rem' }}>
                            {/* Quiz Header Row */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                                <div>
                                    <h3 style={{ margin: 0, color: '#f1f5f9', fontSize: '1.25rem' }}>{quiz.title}</h3>
                                    <div style={{
                                        marginTop: '1rem',
                                        display: 'flex',
                                        gap: '0.75rem',
                                        flexWrap: 'wrap',
                                        width: '100%',
                                        justifyContent: 'flex-start'
                                    }}>
                                        <div style={{
                                            background: 'rgba(99,102,241,0.15)',
                                            border: '1px solid rgba(99,102,241,0.3)',
                                            borderRadius: '0.5rem',
                                            padding: '0.3rem 0.75rem',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.6rem'
                                        }}>
                                            <span style={{ color: '#a5b4fc', fontWeight: '800', fontSize: '1.1rem', letterSpacing: '1px', fontFamily: 'monospace' }}>
                                                {quiz.quizCode}
                                            </span>
                                            <button
                                                onClick={() => handleCopy(quiz.quizCode, quiz.id)}
                                                style={{
                                                    width: 'auto',
                                                    padding: '0.2rem 0.5rem',
                                                    fontSize: '0.7rem',
                                                    background: copiedQuizId === quiz.id ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)',
                                                    border: '1px solid rgba(255,255,255,0.1)',
                                                    color: copiedQuizId === quiz.id ? '#4ade80' : '#94a3b8',
                                                    margin: 0
                                                }}
                                            >
                                                {copiedQuizId === quiz.id ? '✅' : '📋'}
                                            </button>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '0.5rem', padding: '0.25rem 0.75rem', gap: '0.4rem', fontSize: '0.85rem', color: '#94a3b8' }}>
                                            <span>⏱</span> <span>{quiz.duration} min</span>
                                        </div>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            background: quiz.showResults ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                                            border: `1px solid ${quiz.showResults ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                                            color: quiz.showResults ? '#4ade80' : '#f87171',
                                            borderRadius: '0.5rem',
                                            padding: '0.25rem 0.75rem',
                                            gap: '0.4rem',
                                            fontSize: '0.85rem'
                                        }}>
                                            <span>{quiz.showResults ? '📊' : '🔒'}</span>
                                            <span>{quiz.showResults ? 'Results Visible' : 'Results Hidden'}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '0.5rem', padding: '0.25rem 0.75rem', gap: '0.4rem', fontSize: '0.85rem', color: '#94a3b8' }}>
                                            <span>🔄</span> <span>Attempts Limit: {quiz.maxAttempts || 1}</span>
                                        </div>
                                    </div>
                                </div>
                                <div style={{
                                    display: 'flex',
                                    gap: '0.75rem',
                                    flexWrap: 'wrap',
                                    marginTop: '1.5rem',
                                    width: '100%',
                                    justifyContent: 'space-between'
                                }}>
                                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                                        <button
                                            id={`edit-btn-${quiz.id}`}
                                            onClick={() => setEditingQuiz({ ...quiz })}
                                            style={{ width: 'auto', padding: '0.45rem 1.25rem', background: 'rgba(96, 165, 250, 0.1)', border: '1px solid #60a5fa', color: '#60a5fa', fontSize: '0.85rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                        >
                                            ✏️ Edit Settings
                                        </button>
                                        <button
                                            id={`stats-btn-${quiz.id}`}
                                            onClick={() => toggleStats(quiz.id)}
                                            style={{ width: 'auto', padding: '0.45rem 1.25rem', background: 'rgba(165, 180, 252, 0.1)', border: '1px solid #818cf8', color: '#a5b4fc', fontSize: '0.85rem', fontWeight: '600' }}
                                        >
                                            {isExpanded ? '▲ Hide Stats' : '▼ Student Stats'}
                                        </button>
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                                        <button
                                            id={`monitor-btn-${quiz.id}`}
                                            onClick={() => navigate(`/teacher/monitor/${quiz.id}`)}
                                            style={{ width: 'auto', padding: '0.45rem 1.25rem', background: 'rgba(240, 81, 81, 0.1)', border: '1px solid #f87171', color: '#f87171', fontSize: '0.85rem', fontWeight: '600' }}
                                        >
                                            📡 Live Monitor
                                        </button>
                                        <button
                                            id={`delete-btn-${quiz.id}`}
                                            onClick={() => handleDelete(quiz.id)}
                                            style={{ width: 'auto', padding: '0.45rem 0.6rem', background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#f87171', fontSize: '0.85rem' }}
                                            title="Delete Quiz"
                                        >
                                            🗑️
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Attempt Stats Panel */}
                            {isExpanded && (
                                <div style={{ marginTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1.25rem' }}>
                                    {statsLoading[quiz.id] ? (
                                        <p style={{ color: '#64748b', textAlign: 'center' }}>Loading stats...</p>
                                    ) : stats.length === 0 ? (
                                        <p style={{ color: '#475569', textAlign: 'center' }}>No students have started this quiz yet.</p>
                                    ) : (
                                        <>
                                            {/* Summary badges */}
                                            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                                                    <span style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: '#fcd34d', padding: '0.25rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.8rem' }}>
                                                        🟡 Ongoing: {ongoing}
                                                    </span>
                                                    <span style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#4ade80', padding: '0.25rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.8rem' }}>
                                                        ✅ Submitted: {submitted}
                                                    </span>
                                                    <span style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', padding: '0.25rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.8rem' }}>
                                                        ❌ Disqualified: {disqualified}
                                                    </span>
                                                </div>
                                                <button
                                                    onClick={() => downloadExcel(quiz.id, quiz.title)}
                                                    style={{ width: 'auto', padding: '0.4rem 0.8rem', background: '#10b981', color: 'white', fontSize: '0.8rem', fontWeight: '600' }}
                                                >
                                                    📊 Download Excel Report
                                                </button>
                                            </div>

                                            {/* Per-student table */}
                                            <div style={{ overflowX: 'auto' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                                                    <thead>
                                                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                                            {['Student', 'Status', 'Score', 'Started', 'Ended'].map(h => (
                                                                <th key={h} style={{ padding: '0.5rem 0.75rem', color: '#64748b', textAlign: 'left', fontWeight: 500 }}>{h}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {stats.map((s, i) => {
                                                            const sc = statusColor(s.status);
                                                            return (
                                                                <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                                                    <td style={{ padding: '0.6rem 0.75rem', color: '#f1f5f9' }}>👤 {s.studentName}</td>
                                                                    <td style={{ padding: '0.6rem 0.75rem' }}>
                                                                        <span style={{ background: sc.bg, color: sc.color, border: `1px solid ${sc.border}`, padding: '0.15rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem' }}>
                                                                            {s.status}
                                                                        </span>
                                                                    </td>
                                                                    <td style={{ padding: '0.6rem 0.75rem', color: '#f1f5f9', fontWeight: 600 }}>
                                                                        {s.score !== null && s.score !== undefined
                                                                            ? `${s.score} / ${s.totalQuestions}`
                                                                            : <span style={{ color: '#475569' }}>—</span>}
                                                                    </td>
                                                                    <td style={{ padding: '0.6rem 0.75rem', color: '#94a3b8', fontSize: '0.75rem' }}>
                                                                        {s.startTime ? new Date(s.startTime).toLocaleTimeString() : '—'}
                                                                    </td>
                                                                    <td style={{ padding: '0.6rem 0.75rem', color: '#94a3b8', fontSize: '0.75rem' }}>
                                                                        {s.endTime ? new Date(s.endTime).toLocaleTimeString() : <span style={{ color: '#f59e0b' }}>In progress</span>}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })
            )}

            {/* Edit Quiz Modal */}
            {editingQuiz && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '2rem' }}>
                    <div style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem', padding: '2rem', maxWidth: '500px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
                        <h2 style={{ margin: '0 0 1.5rem', color: '#f1f5f9' }}>Edit Quiz Settings</h2>
                        <form onSubmit={handleUpdateQuiz} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                            <div>
                                <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Quiz Title</label>
                                <input
                                    type="text"
                                    value={editingQuiz.title}
                                    onChange={e => setEditingQuiz({ ...editingQuiz, title: e.target.value })}
                                    required
                                />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Duration (min)</label>
                                    <input
                                        type="number"
                                        value={editingQuiz.duration}
                                        onChange={e => setEditingQuiz({ ...editingQuiz, duration: parseInt(e.target.value) })}
                                        required
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Max Attempts</label>
                                    <input
                                        type="number"
                                        value={editingQuiz.maxAttempts}
                                        onChange={e => setEditingQuiz({ ...editingQuiz, maxAttempts: parseInt(e.target.value) })}
                                        required
                                    />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Max Violations</label>
                                    <input
                                        type="number"
                                        value={editingQuiz.maxViolations}
                                        onChange={e => setEditingQuiz({ ...editingQuiz, maxViolations: parseInt(e.target.value) })}
                                        required
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#e2e8f0', cursor: 'pointer', fontSize: '0.875rem' }}>
                                        <input
                                            type="checkbox"
                                            checked={editingQuiz.showResults}
                                            onChange={e => setEditingQuiz({ ...editingQuiz, showResults: e.target.checked })}
                                            style={{ width: 'auto', margin: 0 }}
                                        />
                                        Show Results
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#e2e8f0', cursor: 'pointer', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                                        <input
                                            type="checkbox"
                                            checked={editingQuiz.fullscreenRequired}
                                            onChange={e => setEditingQuiz({ ...editingQuiz, fullscreenRequired: e.target.checked })}
                                            style={{ width: 'auto', margin: 0 }}
                                        />
                                        Force Fullscreen
                                    </label>
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" style={{ flex: 1, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>Save Changes</button>
                                <button type="button" onClick={() => setEditingQuiz(null)} style={{ flex: 1, background: 'transparent', border: '1px solid #475569', color: '#94a3b8' }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
