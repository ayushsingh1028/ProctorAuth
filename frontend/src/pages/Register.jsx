import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

export default function Register() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('STUDENT');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);
        try {
            await api.post('/auth/register', { username, password, role });
            setSuccess('Account created! Redirecting to login...');
            setTimeout(() => navigate('/login'), 1500);
        } catch (err) {
            setError(err.response?.data || 'Registration failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="card">
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🎓</div>
                    <h2 style={{ margin: 0, background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Create Account
                    </h2>
                    <p style={{ color: '#94a3b8', margin: '0.5rem 0 0' }}>Join ProctorAuth</p>
                </div>

                {error && (
                    <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', borderRadius: '0.5rem', padding: '0.75rem', marginBottom: '1rem', color: '#f87171', fontSize: '0.875rem' }}>
                        {error}
                    </div>
                )}
                {success && (
                    <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid #22c55e', borderRadius: '0.5rem', padding: '0.75rem', marginBottom: '1rem', color: '#4ade80', fontSize: '0.875rem' }}>
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <label style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Username</label>
                    <input id="reg-username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Choose a username" required />
                    <label style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Password</label>
                    <input id="reg-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Choose a password" required />
                    <label style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Role</label>
                    <select
                        id="role-select"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        style={{ width: '100%', padding: '0.75rem', margin: '0.5rem 0 1.5rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.5rem', color: 'white', boxSizing: 'border-box' }}
                    >
                        <option value="STUDENT">Student</option>
                        <option value="TEACHER">Teacher</option>
                    </select>
                    <button id="register-btn" type="submit" disabled={loading}>
                        {loading ? 'Creating account...' : 'Create Account'}
                    </button>
                </form>
                <p style={{ textAlign: 'center', margin: '1.5rem 0 0', color: '#64748b', fontSize: '0.875rem' }}>
                    Already have an account?{' '}
                    <Link to="/login" style={{ color: '#60a5fa', textDecoration: 'none' }}>Sign in</Link>
                </p>
            </div>
        </div>
    );
}
