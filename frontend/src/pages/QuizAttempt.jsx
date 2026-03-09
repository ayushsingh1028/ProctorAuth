import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function QuizAttempt() {
    const { quizCode } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [quiz, setQuiz] = useState(null);
    const [attempt, setAttempt] = useState(null);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [violations, setViolations] = useState(0);
    const [warning, setWarning] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [finalScore, setFinalScore] = useState(null);
    const [disqualified, setDisqualified] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const stompClientRef = useRef(null);
    const lastViolationRef = useRef({ type: '', time: 0 });

    // ---------- WebSocket Setup ----------
    const connectWebSocket = useCallback(() => {
        const socket = new SockJS('http://localhost:8080/ws');
        const client = Stomp.over(socket);
        client.debug = null; // suppress debug logs
        client.connect({}, () => {
            stompClientRef.current = client;
        });
    }, []);

    const sendViolation = useCallback((type, attemptId) => {
        if (stompClientRef.current && stompClientRef.current.connected) {
            stompClientRef.current.send('/app/violation', {}, JSON.stringify({
                attemptId,
                studentName: user?.username,
                type,
            }));
        }
    }, [user]);

    // ---------- Proctoring Logic ----------
    const handleViolation = useCallback((type, attemptId, maxViolations) => {
        // Guard: Don't process violations if already submitted or in process of submitting
        if (submitted || submitting) return;

        // Deduplication: Ignore identical violations within 1 second
        const now = Date.now();
        if (lastViolationRef.current.type === type && (now - lastViolationRef.current.time) < 1000) {
            return;
        }
        lastViolationRef.current = { type, time: now };

        setViolations(prev => {
            const next = prev + 1;
            setWarning(`⚠️ Violation detected: ${type.replace(/_/g, ' ')} (${next}/${maxViolations})`);
            sendViolation(type, attemptId);
            if (next >= maxViolations) {
                // Auto-submit on max violations
                setTimeout(() => submitQuiz(attemptId, true), 500);
            }
            return next;
        });
    }, [sendViolation, submitted, submitting]);

    // ---------- Fullscreen ----------
    const enterFullscreen = () => {
        document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => { });
    };

    // ---------- Load Quiz ----------
    useEffect(() => {
        const initQuiz = async () => {
            try {
                const quizRes = await api.get(`/quizzes/join/${quizCode}`);
                setQuiz(quizRes.data);
                setTimeLeft(quizRes.data.duration * 60);

                const attemptRes = await api.post(`/attempts/start/${quizRes.data.id}`);
                const attemptData = attemptRes.data;
                setAttempt(attemptData);
                connectWebSocket();

                if (attemptData.status === 'SUBMITTED' || attemptData.status === 'DISQUALIFIED') {
                    setSubmitted(true);
                    setFinalScore(attemptData.score);
                    setIsFullscreen(false);
                } else {
                    // Calculate remaining time based on startTime
                    const start = new Date(attemptData.startTime).getTime();
                    const now = new Date().getTime();
                    const elapsed = Math.floor((now - start) / 1000);
                    const remaining = Math.max(0, (quizRes.data.duration * 60) - elapsed);
                    setTimeLeft(remaining);

                    if (quizRes.data.fullscreenRequired) {
                        enterFullscreen();
                    }
                }
            } catch (err) {
                setError(err.response?.data?.message || err.message || 'Failed to load quiz. Check the quiz code and try again.');
            } finally {
                setLoading(false);
            }
        };
        initQuiz();
        return () => {
            if (stompClientRef.current) stompClientRef.current.disconnect(() => { });
            document.exitFullscreen?.().catch(() => { });
        };
    }, [quizCode]);

    // ---------- Event Listeners for Proctoring ----------
    useEffect(() => {
        if (!attempt || submitted) return;

        const onFullscreenChange = () => {
            if (!document.fullscreenElement) {
                setIsFullscreen(false);
                handleViolation('EXIT_FULLSCREEN', attempt.id, quiz?.maxViolations);
            } else {
                setIsFullscreen(true);
            }
        };

        const onVisibilityChange = () => {
            if (document.hidden) {
                handleViolation('TAB_SWITCH', attempt.id, quiz?.maxViolations);
            }
        };

        const onBlur = () => {
            handleViolation('BROWSER_BLUR', attempt.id, quiz?.maxViolations);
        };

        document.addEventListener('fullscreenchange', onFullscreenChange);
        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('blur', onBlur);

        return () => {
            document.removeEventListener('fullscreenchange', onFullscreenChange);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            window.removeEventListener('blur', onBlur);
        };
    }, [attempt, quiz, submitted, handleViolation]);

    // ---------- Timer ----------
    useEffect(() => {
        if (!attempt || submitted || timeLeft <= 0) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    submitQuiz(attempt.id, false);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [attempt, submitted, timeLeft]);

    // ---------- Submit ----------

    const submitQuiz = async (attemptId, isDisqualified = false) => {
        if (submitted || submitting) return;
        setSubmitting(true);
        setSubmitError('');

        document.exitFullscreen?.().catch(() => { });

        let score = 0;
        if (quiz?.questions) {
            quiz.questions.forEach(q => {
                if (answers[q.id] === q.correctOption) score++;
            });
        }
        setFinalScore(score);

        try {
            await api.post(`/attempts/submit/${attemptId}`, { score: score });
            setSubmitted(true);
            setDisqualified(isDisqualified);
        } catch (err) {
            console.error('Submit failed', err);
            setSubmitError('Failed to submit quiz. Please try again or contact support.');
        } finally {
            setSubmitting(false);
        }
    };

    // ---------- Post-submit Screen ----------
    if (submitted) {
        const total = quiz?.questions?.length || 0;
        const pct = total > 0 ? Math.round((finalScore / total) * 100) : 0;
        const passed = pct >= 50;
        return (
            <div style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '2rem' }}>
                <div style={{ background: 'rgba(30,41,59,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem', padding: '3rem', maxWidth: '480px', width: '100%', textAlign: 'center' }}>
                    {disqualified ? (
                        <>
                            <div style={{ fontSize: '4rem' }}>❌</div>
                            <h2 style={{ color: '#f87171', margin: '1rem 0 0.5rem' }}>Disqualified</h2>
                            <p style={{ color: '#94a3b8' }}>You exceeded the maximum allowed violations and were automatically removed from the quiz.</p>
                        </>
                    ) : (
                        <>
                            <div style={{ fontSize: '4rem' }}>✅</div>
                            <h2 style={{ color: '#4ade80', margin: '1rem 0 0.5rem' }}>Quiz Submitted!</h2>
                            <p style={{ color: '#94a3b8' }}>Your responses have been recorded.</p>
                        </>
                    )}

                    {quiz?.showResults ? (
                        <div style={{ margin: '2rem 0', padding: '1.5rem', background: 'rgba(15,23,42,0.7)', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.08)' }}>
                            <div style={{ fontSize: '3rem', fontWeight: '800', color: passed ? '#4ade80' : '#f87171' }}>
                                {finalScore} <span style={{ fontSize: '1.5rem', color: '#64748b' }}>/ {total}</span>
                            </div>
                            <div style={{ color: '#94a3b8', marginTop: '0.5rem' }}>{pct}% — {passed ? '🎉 Passed' : '😕 Not Passed'}</div>
                            <div style={{ marginTop: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '9999px', height: '8px', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${pct}%`, background: passed ? 'linear-gradient(90deg, #10b981, #4ade80)' : 'linear-gradient(90deg, #ef4444, #f87171)', borderRadius: '9999px', transition: 'width 1s ease' }} />
                            </div>
                        </div>
                    ) : (
                        <div style={{ margin: '2rem 0', padding: '1.25rem', background: 'rgba(99,102,241,0.1)', borderRadius: '0.75rem', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}>
                            🔒 Your score is not available. The teacher will release results.
                        </div>
                    )}

                    <button id="go-home-btn" onClick={() => navigate('/student')} style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                        Go to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: '#94a3b8' }}>Loading quiz...</div>;
    if (error) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: '#f87171' }}>{error}</div>;

    const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
    const secs = String(timeLeft % 60).padStart(2, '0');
    const timerColor = timeLeft < 60 ? '#ef4444' : timeLeft < 300 ? '#f59e0b' : '#4ade80';

    return (
        <div style={{ minHeight: '100vh', padding: '1.5rem', boxSizing: 'border-box' }}>
            {/* Header Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(30,41,59,0.9)', borderRadius: '0.75rem', padding: '1rem 1.5rem', marginBottom: '1.5rem', border: '1px solid rgba(255,255,255,0.08)' }}>
                <span style={{ color: '#f1f5f9', fontWeight: 600 }}>{quiz?.title}</span>
                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                    <span style={{ color: '#94a3b8', fontSize: '0.875rem' }}>⚠️ Violations: <strong style={{ color: violations >= quiz?.maxViolations ? '#ef4444' : '#f59e0b' }}>{violations}/{quiz?.maxViolations}</strong></span>
                    {quiz?.fullscreenRequired && !isFullscreen && (
                        <button id="enter-fullscreen-btn" onClick={enterFullscreen} style={{ width: 'auto', padding: '0.4rem 1rem', background: 'rgba(245,158,11,0.2)', border: '1px solid #f59e0b', color: '#fcd34d', fontSize: '0.8rem' }}>⤢ Enter Fullscreen</button>
                    )}
                    <span style={{ color: timerColor, fontWeight: 700, fontSize: '1.25rem', fontVariantNumeric: 'tabular-nums' }}>⏱ {mins}:{secs}</span>
                </div>
            </div>

            {/* Warning Banner */}
            {warning && (
                <div id="violation-warning" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444', borderRadius: '0.5rem', padding: '0.75rem 1.25rem', marginBottom: '1.25rem', color: '#f87171', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{warning}</span>
                    <button id="dismiss-warning-btn" onClick={() => setWarning('')} style={{ width: 'auto', padding: '0.25rem 0.75rem', background: 'transparent', border: '1px solid #ef4444', color: '#f87171', fontSize: '0.8rem' }}>Dismiss</button>
                </div>
            )}

            {/* Questions */}
            <div style={{ maxWidth: '720px', margin: '0 auto' }}>
                {quiz?.questions?.map((q, i) => (
                    <div key={q.id} style={{ background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '1rem' }}>
                        <p style={{ color: '#f1f5f9', fontWeight: 500, margin: '0 0 1rem' }}>
                            <span style={{ color: '#a78bfa', marginRight: '0.5rem' }}>Q{i + 1}.</span> {q.text}
                        </p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            {['A', 'B', 'C', 'D'].map(opt => (
                                <label
                                    key={opt}
                                    id={`q${i}-opt-${opt}`}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '0.5rem', cursor: 'pointer',
                                        background: answers[q.id] === opt ? 'rgba(99,102,241,0.2)' : 'rgba(15,23,42,0.6)',
                                        border: answers[q.id] === opt ? '1px solid #6366f1' : '1px solid #334155',
                                        transition: 'all 0.2s',
                                    }}
                                >
                                    <input
                                        type="radio"
                                        name={`q-${q.id}`}
                                        value={opt}
                                        checked={answers[q.id] === opt}
                                        onChange={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}
                                        style={{ width: 'auto', margin: 0 }}
                                    />
                                    <span style={{ color: '#a5b4fc', fontWeight: 600, marginRight: '0.25rem' }}>{opt}.</span>
                                    <span style={{ color: '#e2e8f0' }}>{q[`option${opt}`]}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                ))}

                {submitError && (
                    <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444', borderRadius: '0.5rem', padding: '0.75rem', marginBottom: '1rem', color: '#f87171', textAlign: 'center' }}>
                        {submitError}
                    </div>
                )}

                <button
                    id="submit-quiz-btn"
                    onClick={() => submitQuiz(attempt?.id)}
                    disabled={submitting}
                    style={{ marginTop: '1rem', background: 'linear-gradient(135deg, #10b981, #059669)', opacity: submitting ? 0.7 : 1 }}
                >
                    {submitting ? '⌛ Submitting...' : '✅ Submit Quiz'}
                </button>
            </div>
        </div>
    );
}
