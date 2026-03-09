# 🛡️ Secure Proctored Online Quiz Platform

A full-stack, university-grade online quiz system with real-time proctoring and AI-powered automation, built with **Spring Boot** and **React**.

---

## ✨ Key Features

### 👨‍🏫 For Teachers
- **AI-Powered Generation**: Create entire quizzes instantly using **Google Gemini 2.5 Flash**. Just provide a topic and question count!
- **Real-Time Monitoring**: Watch student violations live via WebSockets, isolated by quiz code.
- **Advanced Management**: Edit quiz settings (duration, attempts, results visibility) or delete quizzes with full data cleanup.
- **Excel Reporting**: Download detailed student reports (scores, violation counts, timestamps) in `.xlsx` format.

### 🎓 For Students
- **Smart Proctoring**: Automatic detection of tab switching, window blurring, and exiting fullscreen.
- **Resume Capability**: Timer and state persistence allows students to resume a quiz if their connection drops or page refreshes.
- **Attempt Limits**: Enforcement of maximum allowed attempts per student.

---

## 📐 Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (React)                  │
│  Teacher Dashboard │ AI Generator │ Live Monitor     │
│  Quiz Attempt (Proctoring) │ Student Stats           │
│         Axios REST calls + SockJS/STOMP WS           │
└─────────────────┬───────────────────────────────────┘
                  │  HTTP (REST) + WebSocket (STOMP)
┌─────────────────▼───────────────────────────────────┐
│              Backend (Spring Boot)                   │
│  AuthController │ QuizController (Management/Export) │
│  GeminiService (AI) │ ExcelService (POI)             │
│  ViolationController (WS) │ Spring Security + JWT   │
└─────────────────┬───────────────────────────────────┘
                  │  JPA / Hibernate
┌─────────────────▼───────────────────────────────────┐
│                  MySQL Database                      │
│  users │ quizzes │ questions │ attempts │ violations  │
└─────────────────────────────────────────────────────┘
```

---

## 🚀 Setup Instructions

### Prerequisites
- Java 17+
- Maven 3.8+
- Node.js 18+
- MySQL 8.0+
- **Gemini API Key** (for AI features)

### 1. Backend Configuration
- Update `backend/src/main/resources/application.properties`:
  ```properties
  spring.datasource.username=root
  spring.datasource.password=YOUR_PASSWORD
  gemini.api.key=YOUR_GEMINI_API_KEY
  ```
- Install dependencies and run:
  ```bash
  cd backend && mvn spring-boot:run
  ```

### 2. Frontend Configuration
- Install dependencies and run:
  ```bash
  cd frontend && npm install && npm run dev
  ```

---

## 🔌 API Reference (Highlights)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/generate` | Generate quiz questions using Gemini AI |
| GET | `/api/quizzes/{id}/export` | Download Excel report for a quiz |
| PUT | `/api/quizzes/{id}` | Update quiz settings/metadata |
| WS | `/ws` | WebSocket endpoint for live proctoring alerts |

---

## 🔍 Smart Proctoring Logic (Refined)

The system uses a multi-layered approach to minimize false positives:
- **Submission Guard**: Violations are automatically disabled during the submission process.
- **Event Deduplication**: Identical violation events triggered by browsers within 1s are treated as a single event.
- **Detection Events**:
  - `fullscreenchange`: Detects bypassing of forced fullscreen mode.
  - `visibilitychange`: Detects tab switching or browser minimization.
  - `window.blur`: Detects clicking on other applications.

---

## ⚠️ Known Limitations
1. **Physical Cheating**: Cannot detect students using external phones or physical cheat sheets.
2. **Privacy**: Webcam monitoring is intentionally omitted to favor student privacy and reduce deployment complexity.

---

## 📁 Project Structure

```
.
├── backend/
│   ├── src/main/java/com/proctorauth/
│   │   ├── service/       # AI (Gemini), Excel (POI), Auth, Quiz
│   │   ├── controller/    # REST Endpoints
│   │   └── model/         # MySQL Entities
│   └── pom.xml            # Includes Apache POI & Gemini SDK
├── frontend/
│   ├── src/pages/
│   │   ├── TeacherDashboard.jsx # Stats & Management
│   │   ├── LiveMonitor.jsx      # Real-time alert feed
│   │   └── QuizAttempt.jsx     # Proctoring & Timer logic
│   └── package.json
└── schema.sql              # MySQL Database Schema
```
