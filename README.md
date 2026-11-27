# 🚀 Smart Student Tracker with Intelligent Attendance Management & Comprehensive Academic Profile System

An autonomous, full-stack academic monitoring and learning ecosystem built for the **5th Semester Information Science & Engineering (ISE) Department** under autonomous VTU academic regulations.

---

## ⚡ Core Features

### 1. 🎨 Cyberpunk Neon Motion UI (Dark & Light Mode)
- High-contrast cyber-glassmorphism theme (`#050814` deep space background, `#0B1026` cards, glowing Neon Cyan `#00F0FF`, Electric Purple `#B026FF`, and Emerald `#00FF9D`).
- Animated 3D cyber-grid canvas with floating neon orbs and 60fps Framer Motion keyframe glow effects.
- Dynamic theme switcher supporting both dark and light modes across all charts, tables, and dashboards.

### 2. 🔐 Strict Role-Based Access Control (Admin | Teacher | Student)
- **Student Portal**:
  - Personal attendance radial gauge against the mandatory **75% VTU statutory cutoff**.
  - Subject-by-subject attendance telemetry with safe absence buffers and recovery targets.
  - Semester SGPA/CGPA cards with graphical credit distribution.
  - 1-click **"Email My Full Marks & Attendance Report to Gmail"**.
- **Teacher Portal**:
  - Session-wise Attendance Marking Roster with "All Present" / "All Absent" toggles and individual P/A status switches.
  - Continuous Internal Evaluation (CIE-1, CIE-2, Continuous Assignments) and SEE Marks Evaluation Grid.
  - Automatic letter grade (`O`, `A+`, `A`, `B+`, `B`, `C`, `F`) and grade point computation.
  - Student Profile Editor & Cohort Directory.
  - Dedicated **Below-75% Subject Shortage Roster** with on-demand alert dispatch.
- **Admin Portal**:
  - Full institutional authority with complete student & faculty CRUD management tables.
  - Department-wide attendance and marks audit analytics.

### 3. 📚 Google Classroom & Notes Hub (`/classroom`)
- **Course Streams**: Chronological announcements, lecture notes, and student Q&A comments.
- **Classwork & Notes (Modules 1 to 5)**: PDF/PPT/Word note downloads and bookmarks.
- **Assignments & Deadlines**: Due-date countdown timers and status pills (`Submitted`, `Pending`, `Overdue`).
- **People Directory**: Course instructor and enrolled cohort roster.

### 4. 🤖 Live Google Gemini AI Assistant Suite
- **Multimodal PDF Analyzer (`POST /api/ai/analyze-classroom-pdf`)**:
  - Direct multimodal PDF inspection via `inline_data: { mime_type: "application/pdf" }` and `pdf-parse` v2.
  - Generates 4-part structured breakdown: **Executive Summary**, **Topic-by-Topic Breakdown**, **Key Definitions/Formulas/Exam Points**, and **5 Practice Questions & Detailed Answers**.
  - Interactive **"Ask AI About This PDF"** conversational drawer.
- **Official Marks Auto-Mailer & AI Shortage Warning**:
  - Whenever marks are saved, an official dark-neon scorecard is emailed to the student's **Gmail** (`student.email`) and In-App notification center.
  - If a student scores `< 50%` in CIE/Assignments or has attendance `< 75%`, Gemini AI automatically generates a personalized **Academic Warning & 7-Day Recovery Study Plan** emailed to the student and Subject Teacher.
- **Role-Adaptive AI Copilot (`POST /api/ai/chat`)**:
  - Handles student scorecard emails, attendance buffer simulations, SEE target grade calculations, and teacher cohort audit queries.

### 5. 📱 Dual-Channel Instant Alert Engine (Gmail SMTP + SMS)
- Real-time parallel dispatch via **Nodemailer SMTP** (Gmail) and **Fast2SMS / Twilio REST APIs**.
- Hooks into `POST /api/attendance/mark`:
  - Instant Absent Alert sent to student's Gmail & Mobile SMS.
  - Immediate `< 75%` Critical Shortage Alert sent to the student and a consolidated report sent to the Subject Teacher.
- Safe non-blocking development fallback (`SIMULATED_DEV` mode) when SMTP/SMS keys are unconfigured.

---

## 🏛️ Standardized 5th Sem ISE Curriculum
| Course Code | Course Name | Credits |
|---|---|---|
| **21IS51** | Software Engineering & Architecture | 4.0 |
| **21IS52** | Computer Networks & Protocols | 4.0 |
| **21IS53** | Database Management Systems & Modeling | 4.0 |
| **21IS54** | Full Stack Web Development | 3.0 |
| **21IS55** | Cloud Computing & Distributed Systems | 3.0 |
| **21ISL56** | Database & Networks Laboratory | 1.5 |

---

## 🛠️ Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS, Framer Motion, Chart.js, React-Chartjs-2, Lucide React, React Router 7.
- **Backend**: Node.js (ESM), Express 5, Prisma ORM, SQLite (`dev.db`), Nodemailer, JWT, bcryptjs, pdf-parse v2, Google Gemini API.

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone <repository-url>
cd smart-student-tracker
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your `GEMINI_API_KEY` and optional Gmail SMTP / SMS credentials.

### 4. Database Setup & Seeding
```bash
npx prisma db push
npm run seed
```

### 5. Start Application
```bash
# Start Backend Server (Port 5000)
npm run server

# Start Frontend Dev Server (Port 5173)
npm run dev
```

---

## 🔑 Demo Login Credentials
- **Admin**: `ADM-01` / `admin123`
- **Teacher**: `FAC-ISE-101` / `teacher123`
- **Student**: `1MS21IS001` / `student123`

---

## 📄 License
This project is developed for academic evaluation under VTU Autonomous curriculum guidelines.
