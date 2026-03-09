import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import api from '../services/api';

export default function LiveMonitor() {
    const { quizId } = useParams();
    const navigate = useNavigate();
    const [alerts, setAlerts] = useState([]);
    const [connected, setConnected] = useState(false);
    const stompRef = useRef(null);

    const VIOLATION_STYLE = {
        EXIT_FULLSCREEN: { bg: 'rgba(239,68,68,0.1)', border: '#ef4444', color: '#f87171', icon: '🖥️' },
        TAB_SWITCH: { bg: 'rgba(245,158,11,0.1)', border: '#f59e0b', color: '#fcd34d', icon: '🔄' },
        WINDOW_MINIMIZE: { bg: 'rgba(99,102,241,0.1)', border: '#6366f1', color: '#a5b4fc', icon: '🔽' },
        BROWSER_BLUR: { bg: 'rgba(236,72,153,0.1)', border: '#ec4899', color: '#f9a8d4', icon: '👁️' },
    };

    // Load historical violations for this quiz on mount
    useEffect(() => {
        api.get(`/violations/quiz/${quizId}`)
            .then(res => {
                if (res.data && res.data.length > 0) {
                    // Add a unique id to each historical alert for React keys
                    const historical = res.data.map((v, i) => ({ ...v, id: `hist-${i}` }));
                    setAlerts(historical);
                }
            })
            .catch(err => console.error('Failed to load violation history:', err));
    }, [quizId]);

    // Connect WebSocket to receive live violations
    useEffect(() => {
        const socket = new SockJS('http://localhost:8080/ws');
        const client = Stomp.over(socket);
        client.debug = null;

        client.connect({}, () => {
            setConnected(true);
            // Subscribe to all alerts; filter to this quiz is handled by quizId in alerts
            client.subscribe('/topic/alerts', (message) => {
                try {
                    const violation = JSON.parse(message.body);
                    // Filter alerts by the current quizId
                    if (violation.quizId && violation.quizId.toString() === quizId.toString()) {
                        setAlerts(prev => [{ ...violation, id: Date.now() }, ...prev]);
                    }
                } catch (e) {
                    console.error('Failed to parse WS message:', e);
                }
            });
        }, (err) => {
            console.error('WebSocket connection error:', err);
            setConnected(false);
        });

        stompRef.current = client;

        return () => {
            if (stompRef.current && stompRef.current.connected) {
                stompRef.current.disconnect(() => { });
            }
        };
    }, []);

    // Group violations by student name for summary
    const statsMap = {};
    alerts.forEach(a => {
        if (a.studentName) {
            statsMap[a.studentName] = (statsMap[a.studentName] || 0) + 1;
        }
    });

    return (
        <div style={{ minHeight: '100vh', padding: '1.5rem', boxSizing: 'border-box' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                    <h1 style={{ margin: 0, background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        📡 Live Monitor
                    </h1>
                    <p style={{ color: '#64748b', margin: '0.25rem 0 0' }}>Real-time proctoring for Quiz #{quizId}</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <span style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.9rem',
                        borderRadius: '9999px',
                        background: connected ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                        border: `1px solid ${connected ? '#10b981' : '#ef4444'}`,
                        color: connected ? '#4ade80' : '#f87171', fontSize: '0.8rem'
                    }}>
                        <span style={{
                            width: '8px', height: '8px', borderRadius: '50%',
                            background: connected ? '#4ade80' : '#ef4444', display: 'inline-block',
                            animation: connected ? 'pulse 1.5s infinite' : 'none'
                        }} />
                        {connected ? 'Live' : 'Connecting...'}
                    </span>
                    <button id="back-btn" onClick={() => navigate('/teacher')}
                        style={{ width: 'auto', padding: '0.5rem 1rem', background: 'transparent', border: '1px solid #475569', color: '#94a3b8' }}>
                        ← Dashboard
                    </button>
                </div>
            </div>

            {/* Stats Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                {[
                    { label: 'Total Violations', value: alerts.length, color: '#60a5fa' },
                    { label: 'Students Flagged', value: Object.keys(statsMap).length, color: '#a78bfa' },
                    { label: 'Most Violations', value: Object.values(statsMap).length > 0 ? Math.max(...Object.values(statsMap)) : 0, color: '#f87171' },
                ].map(stat => (
                    <div key={stat.label} style={{ background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '0.75rem', padding: '1.25rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '2rem', fontWeight: '700', color: stat.color }}>{stat.value}</div>
                        <div style={{ color: '#94a3b8', fontSize: '0.875rem' }}>{stat.label}</div>
                    </div>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '1.5rem' }}>
                {/* Student Summary */}
                <div>
                    <h3 style={{ color: '#f1f5f9', margin: '0 0 1rem' }}>👥 Student Summary</h3>
                    {Object.keys(statsMap).length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '2rem', color: '#475569', background: 'rgba(30,41,59,0.7)', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.08)' }}>
                            <div style={{ fontSize: '2rem' }}>✅</div>
                            <p style={{ margin: '0.5rem 0 0' }}>No violations detected yet</p>
                        </div>
                    ) : (
                        Object.entries(statsMap)
                            .sort((a, b) => b[1] - a[1]) // sort by most violations
                            .map(([name, count]) => (
                                <div key={name} style={{ background: 'rgba(30,41,59,0.7)', border: `1px solid ${count >= 3 ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.08)'}`, borderRadius: '0.75rem', padding: '1rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ color: '#f1f5f9' }}>👤 {name}</span>
                                    <span style={{ background: count >= 3 ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)', color: count >= 3 ? '#f87171' : '#fcd34d', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontWeight: 600, fontSize: '0.875rem' }}>
                                        {count} violation{count !== 1 ? 's' : ''}
                                        {count >= 3 && ' ⚠️'}
                                    </span>
                                </div>
                            ))
                    )}
                </div>

                {/* Live Alert Feed */}
                <div>
                    <h3 style={{ color: '#f1f5f9', margin: '0 0 1rem' }}>🔔 Alert Feed ({alerts.length})</h3>
                    <div style={{ maxHeight: '65vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingRight: '0.25rem' }}>
                        {alerts.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '2rem', color: '#475569', background: 'rgba(30,41,59,0.7)', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.08)' }}>
                                <div style={{ fontSize: '2rem' }}>📻</div>
                                <p style={{ margin: '0.5rem 0 0' }}>Waiting for alerts...</p>
                                <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#334155' }}>Students must join &amp; trigger a violation for this to update</p>
                            </div>
                        ) : (
                            alerts.map((alert) => {
                                const style = VIOLATION_STYLE[alert.type] || VIOLATION_STYLE.BROWSER_BLUR;
                                return (
                                    <div key={alert.id} style={{ background: style.bg, border: `1px solid ${style.border}`, borderRadius: '0.75rem', padding: '0.875rem 1rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                                            <span style={{ color: '#f1f5f9', fontWeight: 500 }}>
                                                {style.icon} <strong>{alert.studentName || 'Unknown Student'}</strong>
                                            </span>
                                            <span style={{ background: style.bg, color: style.color, padding: '0.15rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', border: `1px solid ${style.border}`, whiteSpace: 'nowrap' }}>
                                                {alert.type?.replace(/_/g, ' ')}
                                            </span>
                                        </div>
                                        <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
                                            🕐 {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : 'Just now'}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
      `}</style>
        </div>
    );
}
