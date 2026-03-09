import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const emptyQuestion = () => ({
    text: '', optionA: '', optionB: '', optionC: '', optionD: '', correctOption: 'A'
});

export default function CreateQuiz() {
    const navigate = useNavigate();
    const [title, setTitle] = useState('');
    const [duration, setDuration] = useState(30);
    const [fullscreenRequired, setFullscreenRequired] = useState(true);
    const [maxViolations, setMaxViolations] = useState(3);
    const [showResults, setShowResults] = useState(true);
    const [maxAttempts, setMaxAttempts] = useState(1);
    const [questions, setQuestions] = useState([emptyQuestion()]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // AI Assistant state
    const [aiInput, setAiInput] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const [showAiAssistant, setShowAiAssistant] = useState(false);

    const addQuestion = () => setQuestions([...questions, emptyQuestion()]);

    const handleAiGenerate = async () => {
        if (!aiInput.trim()) return;
        setAiLoading(true);
        setError('');
        try {
            const res = await api.post('/ai/generate', { input: aiInput });
            if (res.data && Array.isArray(res.data)) {
                // Prepend or replace? Let's replace if it's the first time, otherwise append
                if (questions.length === 1 && !questions[0].text) {
                    setQuestions(res.data);
                } else {
                    setQuestions([...questions, ...res.data]);
                }
                setShowAiAssistant(false);
                setAiInput('');
            }
        } catch (err) {
            setError('AI Generation failed. Please try again or create manually.');
        } finally {
            setAiLoading(false);
        }
    };

    const updateQuestion = (index, field, value) => {
        const updated = [...questions];
        updated[index][field] = value;
        setQuestions(updated);
    };

    const removeQuestion = (index) => {
        if (questions.length === 1) return;
        setQuestions(questions.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.post('/quizzes', { title, duration, fullscreenRequired, maxViolations, showResults, maxAttempts, questions });
            navigate('/teacher');
        } catch (err) {
            setError('Failed to create quiz. Please check your inputs.');
        } finally {
            setLoading(false);
        }
    };

    const inputStyle = { width: '100%', padding: '0.6rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '0.5rem', color: 'white', boxSizing: 'border-box', marginBottom: '0.75rem' };
    const labelStyle = { color: '#94a3b8', fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' };

    return (
        <div style={{ minHeight: '100vh', padding: '2rem', boxSizing: 'border-box', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button id="back-btn" onClick={() => navigate('/teacher')} style={{ width: 'auto', padding: '0.5rem 1rem', background: 'transparent', border: '1px solid #475569', color: '#94a3b8' }}>← Back</button>
                    <h1 style={{ margin: 0, background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Create Quiz</h1>
                </div>
                <button
                    type="button"
                    onClick={() => setShowAiAssistant(!showAiAssistant)}
                    style={{
                        width: 'auto',
                        padding: '0.6rem 1.2rem',
                        background: 'linear-gradient(135deg, #818cf8, #6366f1)',
                        border: 'none',
                        color: 'white',
                        borderRadius: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontWeight: 600,
                        boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)'
                    }}
                >
                    {showAiAssistant ? '✨ Close AI Assistant' : '✨ AI Quiz Assistant'}
                </button>
            </div>

            {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', borderRadius: '0.5rem', padding: '0.75rem', marginBottom: '1rem', color: '#f87171' }}>{error}</div>}

            {/* AI Assistant Section */}
            {showAiAssistant && (
                <div style={{
                    background: 'rgba(99, 102, 241, 0.1)',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    borderRadius: '0.75rem',
                    padding: '1.5rem',
                    marginBottom: '2rem',
                    animation: 'fadeIn 0.3s ease'
                }}>
                    <h3 style={{ color: '#a5b4fc', marginTop: 0 }}>✨ Generate with Gemini AI</h3>
                    <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1rem' }}>
                        Paste your text content, notes, or even raw questions below. Gemini will automatically generate 10 multiple-choice questions for you.
                    </p>
                    <textarea
                        id="ai-content-input"
                        style={{ ...inputStyle, minHeight: '150px', resize: 'vertical' }}
                        placeholder="Paste your content here..."
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                    />
                    <button
                        type="button"
                        onClick={handleAiGenerate}
                        disabled={aiLoading || !aiInput.trim()}
                        style={{
                            background: aiLoading ? '#475569' : '#6366f1',
                            color: 'white',
                            opacity: aiLoading || !aiInput.trim() ? 0.7 : 1
                        }}
                    >
                        {aiLoading ? '⌛ Generating Questions...' : '🪄 Generate 10 Questions'}
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit}>
                {/* Quiz Settings */}
                <div style={{ background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '1.5rem' }}>
                    <h3 style={{ color: '#f1f5f9', marginTop: 0 }}>Quiz Settings</h3>
                    <label style={labelStyle}>Quiz Title</label>
                    <input id="quiz-title" style={inputStyle} type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Chapter 3 - Data Structures" required />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                            <label style={labelStyle}>Duration (minutes)</label>
                            <input id="quiz-duration" style={inputStyle} type="number" value={duration} onChange={e => setDuration(Number(e.target.value))} min={1} required />
                        </div>
                        <div>
                            <label style={labelStyle}>Max Violations</label>
                            <input id="quiz-max-violations" style={inputStyle} type="number" value={maxViolations} onChange={e => setMaxViolations(Number(e.target.value))} min={1} required />
                        </div>
                        <div>
                            <label style={labelStyle}>Max Attempts Per Student</label>
                            <input id="quiz-max-attempts" style={inputStyle} type="number" value={maxAttempts} onChange={e => setMaxAttempts(Number(e.target.value))} min={1} required />
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <input
                                id="fullscreen-toggle"
                                type="checkbox"
                                checked={fullscreenRequired}
                                onChange={e => setFullscreenRequired(e.target.checked)}
                                style={{ width: 'auto', margin: 0 }}
                            />
                            <label style={{ ...labelStyle, margin: 0, cursor: 'pointer' }}>🖥️ Require Fullscreen Mode</label>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <input
                                id="show-results-toggle"
                                type="checkbox"
                                checked={showResults}
                                onChange={e => setShowResults(e.target.checked)}
                                style={{ width: 'auto', margin: 0 }}
                            />
                            <label style={{ ...labelStyle, margin: 0, cursor: 'pointer' }}>📊 Show Score to Students After Submission</label>
                        </div>
                    </div>
                </div>

                {/* Questions */}
                <h3 style={{ color: '#f1f5f9', marginBottom: '1rem' }}>Questions ({questions.length})</h3>
                {questions.map((q, i) => (
                    <div key={i} style={{ background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <span style={{ color: '#a78bfa', fontWeight: 600 }}>Question {i + 1}</span>
                            {questions.length > 1 && (
                                <button type="button" id={`remove-q-${i}`} onClick={() => removeQuestion(i)} style={{ width: 'auto', padding: '0.25rem 0.75rem', background: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444', color: '#f87171', fontSize: '0.8rem' }}>Remove</button>
                            )}
                        </div>
                        <label style={labelStyle}>Question Text</label>
                        <input id={`q-text-${i}`} style={inputStyle} type="text" value={q.text} onChange={e => updateQuestion(i, 'text', e.target.value)} placeholder="Enter question..." required />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            {['A', 'B', 'C', 'D'].map(opt => (
                                <div key={opt}>
                                    <label style={labelStyle}>Option {opt}</label>
                                    <input id={`q-${i}-opt-${opt}`} style={inputStyle} type="text" value={q[`option${opt}`]} onChange={e => updateQuestion(i, `option${opt}`, e.target.value)} placeholder={`Option ${opt}`} required />
                                </div>
                            ))}
                        </div>
                        <label style={labelStyle}>Correct Answer</label>
                        <select
                            id={`q-correct-${i}`}
                            value={q.correctOption}
                            onChange={e => updateQuestion(i, 'correctOption', e.target.value)}
                            style={{ ...inputStyle, marginBottom: 0 }}
                        >
                            <option value="A">A</option>
                            <option value="B">B</option>
                            <option value="C">C</option>
                            <option value="D">D</option>
                        </select>
                    </div>
                ))}

                <button
                    id="add-question-btn"
                    type="button"
                    onClick={addQuestion}
                    style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid #6366f1', color: '#a5b4fc', marginBottom: '1.5rem' }}
                >
                    + Add Question
                </button>

                <button id="submit-quiz-btn" type="submit" disabled={loading}>
                    {loading ? 'Creating Quiz...' : '🚀 Create Quiz'}
                </button>
            </form>
        </div>
    );
}
