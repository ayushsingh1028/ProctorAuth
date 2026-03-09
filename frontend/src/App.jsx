import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import CreateQuiz from './pages/CreateQuiz';
import QuizAttempt from './pages/QuizAttempt';
import LiveMonitor from './pages/LiveMonitor';

const ProtectedRoute = ({ children, role }) => {
    const { user, loading } = useAuth();

    if (loading) return <div>Loading...</div>;
    if (!user) return <Navigate to="/login" />;
    if (role && user.role !== role) {
        return <Navigate to={user.role === 'ROLE_TEACHER' ? '/teacher' : '/student'} />;
    }
    return children;
};

function App() {
    return (
        <AuthProvider>
            <Router>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    <Route path="/teacher" element={
                        <ProtectedRoute role="ROLE_TEACHER">
                            <TeacherDashboard />
                        </ProtectedRoute>
                    } />

                    <Route path="/teacher/create-quiz" element={
                        <ProtectedRoute role="ROLE_TEACHER">
                            <CreateQuiz />
                        </ProtectedRoute>
                    } />

                    <Route path="/teacher/monitor/:quizId" element={
                        <ProtectedRoute role="ROLE_TEACHER">
                            <LiveMonitor />
                        </ProtectedRoute>
                    } />

                    <Route path="/student" element={
                        <ProtectedRoute role="ROLE_STUDENT">
                            <StudentDashboard />
                        </ProtectedRoute>
                    } />

                    <Route path="/student/quiz/:quizCode" element={
                        <ProtectedRoute role="ROLE_STUDENT">
                            <QuizAttempt />
                        </ProtectedRoute>
                    } />

                    <Route path="/" element={<Navigate to="/login" />} />
                </Routes>
            </Router>
        </AuthProvider>
    );
}

export default App;
