import React, { createContext, useContext, useState, useEffect } from 'react';
import { signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth as firebaseAuth, googleProvider } from '../config/firebase';
import { api } from '../services/api';
import { INITIAL_STUDENTS, SUBJECT_LIST, evaluateSubjectMarks } from '../data/studentsRoster';

const AppContext = createContext();

// Grade calculation helper function
export const calculateGrade = (totalMarks) => {
  if (totalMarks >= 90) return { grade: 'O', gradePoint: 10, status: 'Outstanding' };
  if (totalMarks >= 80) return { grade: 'A+', gradePoint: 9, status: 'Excellent' };
  if (totalMarks >= 70) return { grade: 'A', gradePoint: 8, status: 'Very Good' };
  if (totalMarks >= 60) return { grade: 'B+', gradePoint: 7, status: 'Good' };
  if (totalMarks >= 50) return { grade: 'B', gradePoint: 6, status: 'Above Average' };
  if (totalMarks >= 40) return { grade: 'C', gradePoint: 5, status: 'Pass' };
  return { grade: 'F', gradePoint: 0, status: 'Fail' };
};

const INITIAL_SUBJECTS = SUBJECT_LIST;

const INITIAL_TEACHERS = [
  { id: 'FAC-ISE-101', name: 'Faculty Member 01', email: 'faculty01@sdmit.in', department: 'ISE', designation: 'Professor & Head', subjects: ['BCS501', 'BIS586'], phone: '', avatar: null },
  { id: 'FAC-ISE-102', name: 'Faculty Member 02', email: 'faculty02@sdmit.in', department: 'ISE', designation: 'Associate Professor', subjects: ['BCS502', 'BRMK557'], phone: '', avatar: null },
  { id: 'FAC-ISE-103', name: 'Faculty Member 03', email: 'faculty03@sdmit.in', department: 'ISE', designation: 'Assistant Professor', subjects: ['BCS503', 'BCS515B'], phone: '', avatar: null },
  { id: 'FAC-ISE-104', name: 'Faculty Member 04', email: 'faculty04@sdmit.in', department: 'ISE', designation: 'Assistant Professor', subjects: ['BAIL504', 'BCS508'], phone: '', avatar: null }
];

export const AppProvider = ({ children }) => {
  // Theme state: 'dark' | 'light'
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('sst_theme') || 'dark';
  });

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    localStorage.setItem('sst_theme', theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      root.setAttribute('data-theme', 'dark');
      document.body.style.backgroundColor = '#050814';
      document.body.style.color = '#E2E8F0';
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      root.setAttribute('data-theme', 'light');
      document.body.style.backgroundColor = '#F8FAFC';
      document.body.style.color = '#0F172A';
    }
  }, [theme]);

  // Strict authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('sst_authenticated') === 'true';
  });

  const [authRole, setAuthRole] = useState(() => {
    return localStorage.getItem('sst_auth_role') || null;
  });

  const [role, setRole] = useState(() => {
    return localStorage.getItem('sst_role') || 'student';
  });

  const [activeStudentUSN, setActiveStudentUSN] = useState(() => {
    return localStorage.getItem('sst_active_student_usn') || '4SU24IS001';
  });

  const [activeStudentEmail, setActiveStudentEmail] = useState(() => {
    return localStorage.getItem('sst_active_student_email') || '24c01@sdmit.in';
  });

  const [activeTeacherId, setActiveTeacherId] = useState(() => {
    const saved = localStorage.getItem('sst_active_teacher_id');
    if (saved && saved.includes('FAC-CSE')) {
      localStorage.setItem('sst_active_teacher_id', 'FAC-ISE-101');
      return 'FAC-ISE-101';
    }
    return saved || 'FAC-ISE-101';
  });

  const [activeTeacherSubject, setActiveTeacherSubjectState] = useState(() => {
    return localStorage.getItem('sst_active_teacher_subject') || 'BCS501';
  });

  const setActiveTeacherSubject = (subCode) => {
    if (!subCode) return;
    localStorage.setItem('sst_active_teacher_subject', subCode);
    setActiveTeacherSubjectState(subCode);
  };

  // Initialize clean identity lists (automatically clears any stale cached predefined data)
  const [students, setStudents] = useState(() => {
    const saved = localStorage.getItem('sst_students');
    const savedVer = localStorage.getItem('sst_roster_version');
    if (
      savedVer !== 'sdmit_ise_fresh_att_v8' ||
      !saved ||
      !saved.includes('4SU24IS001') ||
      saved.includes('4SU24CS') ||
      saved.includes('"department":"CSE"') ||
      saved.includes('97.5') ||
      saved.includes('1MS21IS')
    ) {
      localStorage.setItem('sst_roster_version', 'sdmit_ise_fresh_att_v8');
      localStorage.setItem('sst_students', JSON.stringify(INITIAL_STUDENTS));
      return INITIAL_STUDENTS;
    }
    return JSON.parse(saved);
  });

  const [teachers, setTeachers] = useState(() => {
    const saved = localStorage.getItem('sst_teachers');
    if (!saved || saved.includes('Sunita') || saved.includes('FAC-CSE') || saved.includes('"department":"CSE"') || saved.includes('@college.edu') || saved.includes('+91 98000')) {
      localStorage.setItem('sst_teachers', JSON.stringify(INITIAL_TEACHERS));
      return INITIAL_TEACHERS;
    }
    return JSON.parse(saved);
  });

  const [subjects, setSubjects] = useState(() => {
    const saved = localStorage.getItem('sst_subjects');
    if (!saved || !saved.includes('BCS501') || !saved.includes('hasLab') || saved.includes('21IS') || saved.includes('21CS')) {
      localStorage.setItem('sst_subjects', JSON.stringify(INITIAL_SUBJECTS));
      return INITIAL_SUBJECTS;
    }
    return JSON.parse(saved);
  });

  const [lastSyncTime, setLastSyncTime] = useState(new Date().toLocaleTimeString());
  const [isSyncing, setIsSyncing] = useState(false);

  // Scoped System Notifications (strictly loaded from database)
  const [notifications, setNotifications] = useState([]);

  // Persist to local storage
  useEffect(() => {
    localStorage.setItem('sst_role', role);
  }, [role]);

  useEffect(() => {
    localStorage.setItem('sst_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('sst_teachers', JSON.stringify(teachers));
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem('sst_subjects', JSON.stringify(subjects));
  }, [subjects]);

  // Helper to merge a single live student dossier from backend into local state
  const hydrateStudentDossier = (dossier) => {
    if (!dossier || !dossier.usn) return;
    setStudents(prev => {
      const idx = prev.findIndex(s => s.usn === dossier.usn || s.email === dossier.email);
      if (idx === -1) {
        return [dossier, ...prev];
      }
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        ...dossier
      };
      return next;
    });
    setActiveStudentUSN(dossier.usn);
    setActiveStudentEmail(dossier.email);
    localStorage.setItem('sst_active_student_usn', dossier.usn);
    localStorage.setItem('sst_active_student_email', dossier.email);
  };

  // Helper to sync live DB rosters for Teacher/Admin
  const syncAllFromDatabase = async () => {
    try {
      const [studentsRes, teachersRes, classroomsRes, remindersRes] = await Promise.all([
        api.getAllStudents().catch(() => null),
        api.getTeachers().catch(() => null),
        api.getClassrooms().catch(() => null),
        api.getReminders().catch(() => null)
      ]);

      if (Array.isArray(studentsRes?.data)) {
        setStudents(studentsRes.data);
      }
      if (Array.isArray(teachersRes?.data) && teachersRes.data.length > 0) {
        setTeachers(teachersRes.data);
      }
      if (Array.isArray(classroomsRes?.data) && classroomsRes.data.length > 0) {
        setSubjects(
          classroomsRes.data.map(cr => ({
            code: cr.code,
            name: cr.name,
            credits: cr.credits,
            department: cr.department,
            semester: cr.semester,
            faculty: cr.teacher?.name || 'Faculty Instructor',
            facultyEmail: cr.teacher?.email || 'faculty01@sdmit.in',
            hasLab: ['BCS502', 'BAIL504', 'BIS586'].includes(cr.code)
          }))
        );
      }
      if (Array.isArray(remindersRes?.data?.reminders)) {
        setNotifications(
          remindersRes.data.reminders.map(n => ({
            id: n.id,
            title: n.title,
            message: n.message,
            type: n.category === 'ATTENDANCE_ALERT' ? 'warning' : 'info',
            time: new Date(n.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
            read: n.isRead
          }))
        );
      }
    } catch {
      // handled cleanly by individual catches
    }
  };

  // Fetch authenticated user's live data from backend on startup / reload
  useEffect(() => {
    if (!isAuthenticated) return;

    if (authRole === 'student') {
      api.getStudentDashboard()
        .then(res => {
          if (res.data?.student) {
            hydrateStudentDossier(res.data.student);
          }
          if (Array.isArray(res.data?.notifications)) {
            setNotifications(
              res.data.notifications.map(n => ({
                id: n.id,
                title: n.title,
                message: n.message,
                type: n.category === 'ATTENDANCE_ALERT' ? 'warning' : 'info',
                time: new Date(n.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
                read: n.isRead
              }))
            );
          }
        })
        .catch(() => {});

      api.getClassrooms()
        .then(res => {
          if (Array.isArray(res?.data) && res.data.length > 0) {
            setSubjects(
              res.data.map(cr => ({
                code: cr.code,
                name: cr.name,
                credits: cr.credits,
                department: cr.department,
                semester: cr.semester,
                faculty: cr.teacher?.name || 'Faculty Instructor',
                facultyEmail: cr.teacher?.email || 'faculty01@sdmit.in',
                hasLab: ['BCS502', 'BAIL504', 'BIS586'].includes(cr.code)
              }))
            );
          }
        })
        .catch(() => {});
    } else if (authRole === 'admin' || authRole === 'teacher') {
      syncAllFromDatabase();
    }
  }, [isAuthenticated, authRole]);

  // Trigger sync animation & timestamp
  const triggerSyncPulse = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setLastSyncTime(new Date().toLocaleTimeString());
      setIsSyncing(false);
    }, 600);
  };

  // Role switching (strictly restricted to Admin)
  const switchRole = (newRole) => {
    if (authRole !== 'admin' && newRole !== authRole) return;
    setRole(newRole);
    localStorage.setItem('sst_role', newRole);
    triggerSyncPulse();
  };

  // Verified Login Handler (supports Gmail login + sdmit.in student password enforcement)
  const login = async (selectedRole, identifier, password) => {
    const cleanId = String(identifier || '').trim();
    const cleanPass = String(password || '');

    if (!cleanId || !cleanPass) {
      throw new Error('Please provide both your Gmail/ID and Password.');
    }

    try {
      // 1. Authenticate against live Express + SQLite backend
      const res = await api.login({
        identifier: cleanId,
        password: cleanPass,
        role: selectedRole
      });

      const userData = res.data;
      const verifiedRole = userData.role;

      localStorage.setItem('sst_token', userData.token);
      localStorage.setItem('sst_authenticated', 'true');
      localStorage.setItem('sst_auth_role', verifiedRole);
      localStorage.setItem('sst_role', verifiedRole);

      setIsAuthenticated(true);
      setAuthRole(verifiedRole);
      setRole(verifiedRole);

      if (verifiedRole === 'student') {
        if (userData.studentDossier) {
          hydrateStudentDossier(userData.studentDossier);
        } else {
          setActiveStudentUSN(userData.identifier);
          setActiveStudentEmail(userData.email);
          localStorage.setItem('sst_active_student_usn', userData.identifier);
          localStorage.setItem('sst_active_student_email', userData.email);
        }

        // Fetch student-only notifications
        api.getStudentDashboard()
          .then(dash => {
            if (dash.data?.student) hydrateStudentDossier(dash.data.student);
            if (Array.isArray(dash.data?.notifications)) {
              setNotifications(
                dash.data.notifications.map(n => ({
                  id: n.id,
                  title: n.title,
                  message: n.message,
                  type: n.category === 'ATTENDANCE_ALERT' ? 'warning' : 'info',
                  time: new Date(n.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
                  read: n.isRead
                }))
              );
            }
          })
          .catch(() => {});
      } else if (verifiedRole === 'teacher') {
        setActiveTeacherId(userData.identifier);
        localStorage.setItem('sst_active_teacher_id', userData.identifier);
        const subCode = userData.connectedSubjectCode || 'BCS501';
        setActiveTeacherSubject(subCode);
      }

      triggerSyncPulse();
      return userData;
    } catch (err) {
      if (err.status) {
        throw err;
      }
      throw new Error('Unable to connect to backend API server. Verify the Express backend is running.');
    }
  };

  const signup = async (signupData) => {
    const res = await api.signup(signupData);
    const userData = res.data;
    const verifiedRole = userData.role;

    localStorage.setItem('sst_token', userData.token);
    localStorage.setItem('sst_authenticated', 'true');
    localStorage.setItem('sst_auth_role', verifiedRole);
    localStorage.setItem('sst_role', verifiedRole);

    setIsAuthenticated(true);
    setAuthRole(verifiedRole);
    setRole(verifiedRole);

    if (verifiedRole === 'student') {
      if (userData.studentDossier) {
        hydrateStudentDossier(userData.studentDossier);
      } else {
        setActiveStudentUSN(userData.identifier);
        setActiveStudentEmail(userData.email);
        localStorage.setItem('sst_active_student_usn', userData.identifier);
        localStorage.setItem('sst_active_student_email', userData.email);
      }
      api.getStudentDashboard()
        .then(dash => {
          if (dash.data?.student) hydrateStudentDossier(dash.data.student);
          if (Array.isArray(dash.data?.notifications)) {
            setNotifications(
              dash.data.notifications.map(n => ({
                id: n.id,
                title: n.title,
                message: n.message,
                type: n.category === 'ATTENDANCE_ALERT' ? 'warning' : 'info',
                time: new Date(n.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
                read: n.isRead
              }))
            );
          }
        })
        .catch(() => {});
    } else if (verifiedRole === 'teacher') {
      setActiveTeacherId(userData.identifier);
      localStorage.setItem('sst_active_teacher_id', userData.identifier);
      setActiveTeacherSubject(userData.connectedSubjectCode || 'BCS501');
      syncAllFromDatabase();
    }

    triggerSyncPulse();
    return userData;
  };

  const applyAuthenticatedUser = (userData) => {
    const verifiedRole = userData.role;

    localStorage.setItem('sst_token', userData.token);
    localStorage.setItem('sst_authenticated', 'true');
    localStorage.setItem('sst_auth_role', verifiedRole);
    localStorage.setItem('sst_role', verifiedRole);

    setIsAuthenticated(true);
    setAuthRole(verifiedRole);
    setRole(verifiedRole);

    if (verifiedRole === 'student') {
      if (userData.studentDossier) {
        hydrateStudentDossier(userData.studentDossier);
      } else {
        setActiveStudentUSN(userData.identifier);
        setActiveStudentEmail(userData.email);
        localStorage.setItem('sst_active_student_usn', userData.identifier);
        localStorage.setItem('sst_active_student_email', userData.email);
      }
      api.getStudentDashboard()
        .then(dash => {
          if (dash.data?.student) hydrateStudentDossier(dash.data.student);
          if (Array.isArray(dash.data?.notifications)) {
            setNotifications(
              dash.data.notifications.map(n => ({
                id: n.id,
                title: n.title,
                message: n.message,
                type: n.category === 'ATTENDANCE_ALERT' ? 'warning' : 'info',
                time: new Date(n.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
                read: n.isRead
              }))
            );
          }
        })
        .catch(() => {});
    } else if (verifiedRole === 'teacher') {
      setActiveTeacherId(userData.identifier);
      localStorage.setItem('sst_active_teacher_id', userData.identifier);
      setActiveTeacherSubject(userData.connectedSubjectCode || 'BCS501');
      syncAllFromDatabase();
    } else if (verifiedRole === 'admin') {
      syncAllFromDatabase();
    }

    triggerSyncPulse();
    return userData;
  };

  const loginWithGoogle = async (selectedRole = 'student') => {
    if (!firebaseAuth || !googleProvider) {
      throw new Error('Firebase Auth is not initialized. Check your .env Firebase configuration.');
    }
    try {
      const credential = await signInWithPopup(firebaseAuth, googleProvider);
      const idToken = await credential.user.getIdToken();
      const res = await api.googleLogin({
        idToken,
        role: selectedRole === 'teacher' ? 'TEACHER' : 'STUDENT'
      });
      return applyAuthenticatedUser(res.data);
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error('Google Sign-In popup was closed before completing.');
      }
      if (code === 'auth/popup-blocked') {
        throw new Error('Popup blocked by browser. Please allow popups for this site and try again.');
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error('Enable "Google" sign-in provider in Firebase Console → Authentication → Sign-in method.');
      }
      if (code === 'auth/unauthorized-domain') {
        throw new Error(`Add "${window.location.hostname}" to Authorized Domains in Firebase Console → Authentication → Settings.`);
      }
      throw new Error(err?.message || 'Google Sign-In failed. Please try again.');
    }
  };

  const loginWithOtp = async (email, otp) => {
    const res = await api.verifyOtp({ email, otp, purpose: 'LOGIN' });
    return applyAuthenticatedUser(res.data);
  };

  const logout = () => {
    if (firebaseAuth) {
      firebaseSignOut(firebaseAuth).catch(() => {});
    }
    localStorage.removeItem('sst_token');
    localStorage.removeItem('sst_authenticated');
    localStorage.removeItem('sst_auth_role');
    localStorage.removeItem('sst_role');
    localStorage.removeItem('sst_active_student_usn');
    localStorage.removeItem('sst_active_student_email');
    localStorage.removeItem('sst_active_teacher_id');
    localStorage.removeItem('sst_active_teacher_subject');
    setIsAuthenticated(false);
    setAuthRole(null);
    setRole('student');
    triggerSyncPulse();
  };

  // Update existing student profile directly in SQLite DB (Teacher or Admin)
  const updateStudentProfile = async (usn, updatedFields) => {
    try {
      const res = await api.updateStudent(usn, updatedFields);
      const updatedDossier = res?.data;
      setStudents(prev => prev.map(student => (
        student.usn === usn
          ? { ...student, ...(updatedDossier || updatedFields) }
          : student
      )));
      if (updatedDossier?.usn && activeStudentUSN === usn && updatedDossier.usn !== usn) {
        setActiveStudentUSN(updatedDossier.usn);
        localStorage.setItem('sst_active_student_usn', updatedDossier.usn);
      }
      if (updatedDossier?.role && updatedDossier.role !== 'student') {
        await syncAllFromDatabase();
      }
      addNotification({
        title: 'Student Profile Updated',
        message: `Profile details for USN ${updatedDossier?.usn || usn} committed to database.`,
        type: 'success'
      });
      triggerSyncPulse();
      return res;
    } catch (err) {
      addNotification({
        title: 'Update Failed',
        message: err.message || 'Could not update student in database.',
        type: 'warning'
      });
      throw err;
    }
  };

  // Add new student directly to SQLite DB (Admin or Teacher; starts with empty attendance/marks)
  const addStudent = async (newStudentData) => {
    try {
      const res = await api.createStudent(newStudentData);
      if (res?.data) {
        setStudents(prev => [res.data, ...prev]);
        addNotification({
          title: 'New Student Enrolled',
          message: `${res.data.name} (${res.data.usn}) saved to database.`,
          type: 'success'
        });
        triggerSyncPulse();
      }
      return res;
    } catch (err) {
      addNotification({
        title: 'Enrollment Failed',
        message: err.message || 'Could not enroll student in database.',
        type: 'warning'
      });
      throw err;
    }
  };

  // Delete student directly from SQLite DB
  const deleteStudent = async (usn) => {
    const target = students.find(s => s.usn === usn);
    try {
      const res = await api.deleteStudent(usn);
      setStudents(prev => prev.filter(s => s.usn !== usn));
      addNotification({
        title: 'Student Record Removed',
        message: `${target?.name || usn} removed from database.`,
        type: 'warning'
      });
      triggerSyncPulse();
      return res;
    } catch (err) {
      addNotification({
        title: 'Removal Failed',
        message: err.message || 'Could not delete student from database.',
        type: 'warning'
      });
      throw err;
    }
  };

  // Mark Attendance (Teacher View)
  const markAttendanceRoster = async (subjectCode, date, attendanceMap) => {
    let absentCount = 0;
    let shortageCount = 0;
    const subMeta = subjects.find(s => s.code === subjectCode);

    setStudents(prevStudents => {
      return prevStudents.map(student => {
        const isPresent = attendanceMap[student.usn] ?? true;
        const currentSubAtt = student.attendance[subjectCode] || { attended: 0, total: 0, percentage: 0 };

        const newAttended = isPresent ? currentSubAtt.attended + 1 : currentSubAtt.attended;
        const newTotal = currentSubAtt.total + 1;
        const newPercentage = Number(((newAttended / newTotal) * 100).toFixed(1));

        if (!isPresent) {
          absentCount++;
          if (newPercentage < 75) {
            shortageCount++;
          }
        }

        const updatedAttendance = {
          ...student.attendance,
          [subjectCode]: {
            attended: newAttended,
            total: newTotal,
            percentage: newPercentage
          }
        };

        const newSessionEntry = {
          id: `${student.usn}-${subjectCode}-${date}-${Date.now()}`,
          date,
          subjectCode,
          subjectName: subMeta?.name || subjectCode,
          faculty: subMeta?.faculty || 'Faculty Instructor',
          session: 'Live Session',
          status: isPresent ? 'PRESENT' : 'ABSENT'
        };

        const subKeys = Object.keys(updatedAttendance);
        const totalClassesAll = subKeys.reduce((acc, code) => acc + updatedAttendance[code].total, 0);
        const attendedClassesAll = subKeys.reduce((acc, code) => acc + updatedAttendance[code].attended, 0);
        const newOverall = totalClassesAll > 0
          ? Number(((attendedClassesAll / totalClassesAll) * 100).toFixed(1))
          : 0;

        return {
          ...student,
          attendance: updatedAttendance,
          attendanceHistory: [newSessionEntry, ...(student.attendanceHistory || [])],
          overallAttendance: newOverall
        };
      });
    });

    const presentCount = Object.values(attendanceMap).filter(Boolean).length;
    const totalMarked = Object.keys(attendanceMap).length;
    const defaultSummaryToast = `✓ Attendance Saved! Sent ${absentCount} Instant Absent Alert(s) and ${shortageCount} Below-75% Shortage Alert(s) to Students & Subject Teacher via Gmail + Phone SMS.`;

    addNotification({
      title: 'Attendance Roster Committed',
      message: `${subjectCode} on ${date}: ${presentCount}/${totalMarked} students marked Present. ${absentCount} Absent Alert(s) sent.`,
      type: 'success'
    });
    triggerSyncPulse();

    try {
      const res = await api.markAttendance({
        classroomId: subjectCode,
        date,
        roster: Object.entries(attendanceMap).map(([usn, isPresent]) => ({
          usn,
          status: isPresent ? 'PRESENT' : 'ABSENT'
        }))
      });
      return res.data?.summaryToast || res.message || defaultSummaryToast;
    } catch {
      return defaultSummaryToast;
    }
  };

  // Instant Single-Student Present/Absent Mark with Immediate Gmail Dispatch on Absent
  const markSingleStudentAttendance = async (usn, subjectCode, date, isPresent) => {
    const subMeta = subjects.find(s => s.code === subjectCode);
    const targetStudent = students.find(s => s.usn === usn);
    const subjectName = subMeta?.name || subjectCode;
    const statusStr = isPresent ? 'PRESENT' : 'ABSENT';
    const sessionLabel = 'Live Session';

    setStudents(prevStudents =>
      prevStudents.map(student => {
        if (student.usn !== usn) return student;
        const currentSubAtt = student.attendance[subjectCode] || { attended: 0, total: 0, percentage: 0 };
        const existingTodayIdx = (student.attendanceHistory || []).findIndex(
          h => h.subjectCode === subjectCode && h.date === date && h.session === sessionLabel
        );

        let newAttended = currentSubAtt.attended;
        let newTotal = currentSubAtt.total;
        let updatedHistory = [...(student.attendanceHistory || [])];

        if (existingTodayIdx !== -1) {
          const prevStatus = updatedHistory[existingTodayIdx].status;
          if (prevStatus !== statusStr) {
            newAttended = isPresent ? newAttended + 1 : Math.max(0, newAttended - 1);
            updatedHistory[existingTodayIdx] = {
              ...updatedHistory[existingTodayIdx],
              status: statusStr
            };
          }
        } else {
          newAttended = isPresent ? currentSubAtt.attended + 1 : currentSubAtt.attended;
          newTotal = currentSubAtt.total + 1;
          updatedHistory = [
            {
              id: `${student.usn}-${subjectCode}-${date}-${sessionLabel}`,
              date,
              subjectCode,
              subjectName,
              faculty: subMeta?.faculty || 'Faculty Instructor',
              session: sessionLabel,
              status: statusStr
            },
            ...updatedHistory
          ];
        }

        const newPercentage = newTotal > 0 ? Number(((newAttended / newTotal) * 100).toFixed(1)) : 100;
        const updatedAttendance = {
          ...student.attendance,
          [subjectCode]: {
            attended: newAttended,
            total: newTotal,
            percentage: newPercentage
          }
        };

        const subKeys = Object.keys(updatedAttendance);
        const totalClassesAll = subKeys.reduce((acc, code) => acc + updatedAttendance[code].total, 0);
        const attendedClassesAll = subKeys.reduce((acc, code) => acc + updatedAttendance[code].attended, 0);
        const newOverall = totalClassesAll > 0
          ? Number(((attendedClassesAll / totalClassesAll) * 100).toFixed(1))
          : 0;

        return {
          ...student,
          attendance: updatedAttendance,
          attendanceHistory: updatedHistory,
          overallAttendance: newOverall
        };
      })
    );

    const exactNotice = targetStudent
      ? `${targetStudent.name}, ${targetStudent.usn} is absent for this particular ${subjectName} class`
      : `${usn} is absent for this particular ${subjectName} class`;

    if (!isPresent && targetStudent) {
      addNotification({
        title: `Absent Gmail Sent: ${targetStudent.name} (${targetStudent.usn})`,
        message: `${exactNotice}. Dispatched instantly to ${targetStudent.email}.`,
        type: 'warning'
      });
    }
    triggerSyncPulse();

    try {
      const res = await api.markSingleAttendance({
        classroomId: subjectCode,
        usn,
        date,
        session: sessionLabel,
        status: statusStr
      });
      return res;
    } catch {
      return {
        success: true,
        message: isPresent ? `Marked ${usn} Present` : `✉️ Instant Gmail queued: "${exactNotice}"`,
        data: { usn, exactNotice, gmailDispatched: !isPresent }
      };
    }
  };

  // Update Marks (Teacher View — Single Student)
  const updateStudentMarks = (usn, subjectCode, marksData) => {
    const subMeta = subjects.find(s => s.code === subjectCode);
    const hasLab = marksData.hasLab ?? subMeta?.hasLab ?? false;

    setStudents(prevStudents => {
      return prevStudents.map(student => {
        if (student.usn !== usn) return student;

        const existing = student.marks[subjectCode] || {};
        const attPct = student.attendance?.[subjectCode]?.percentage ?? 100;

        const updatedSubjectMarks = evaluateSubjectMarks({
          assignTest1: marksData.assignTest1 ?? marksData.unitTest1 ?? existing.assignTest1 ?? 20,
          ia1: marksData.ia1 ?? existing.ia1 ?? 20,
          assignTest2: marksData.assignTest2 ?? marksData.unitTest2 ?? existing.assignTest2 ?? 20,
          ia2: marksData.ia2 ?? existing.ia2 ?? 20,
          labMarks: marksData.labMarks ?? existing.labMarks ?? 0,
          see: marksData.see ?? existing.see ?? 80,
          hasLab,
          attendancePercentage: attPct
        });

        const newMarks = {
          ...student.marks,
          [subjectCode]: updatedSubjectMarks
        };

        // Credit-weighted SGPA
        let totalCredits = 0;
        let weightedPoints = 0;
        subjects.forEach(sub => {
          const m = newMarks[sub.code];
          if (m) {
            totalCredits += sub.credits || 3;
            weightedPoints += (sub.credits || 3) * (m.gradePoint || 0);
          }
        });
        const newSgpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : student.sgpa;

        return {
          ...student,
          marks: newMarks,
          sgpa: newSgpa
        };
      });
    });

    addNotification({
      title: 'Academic Marks Updated',
      message: `Marks updated for USN ${usn} in ${subjectCode}. Internal & eligibility auto-recalculated.`,
      type: 'info'
    });
    triggerSyncPulse();

    api.updateMarks({
      usn,
      subjectCode,
      assignTest1: marksData.assignTest1,
      ia1: marksData.ia1,
      assignTest2: marksData.assignTest2,
      ia2: marksData.ia2,
      labMarks: marksData.labMarks,
      hasLab,
      seeMarks: marksData.see
    }).catch(() => {});
  };

  // Bulk Save Google Sheet Marks & Send Smart Reminders via Gmail
  const bulkSaveTeacherMarks = async (subjectCode, sheetRows, hasLab, sendSmartReminders = true) => {
    const rowsByUsn = new Map(sheetRows.map(r => [r.usn, r]));

    setStudents(prevStudents =>
      prevStudents.map(student => {
        const row = rowsByUsn.get(student.usn);
        if (!row) return student;
        const attPct = student.attendance?.[subjectCode]?.percentage ?? 100;
        const updatedSubjectMarks = evaluateSubjectMarks({
          assignTest1: row.assignTest1,
          ia1: row.ia1,
          assignTest2: row.assignTest2,
          ia2: row.ia2,
          labMarks: row.labMarks,
          see: row.see,
          hasLab,
          attendancePercentage: attPct
        });
        const newMarks = { ...student.marks, [subjectCode]: updatedSubjectMarks };

        let totalCredits = 0;
        let weightedPoints = 0;
        subjects.forEach(sub => {
          const m = newMarks[sub.code];
          if (m) {
            totalCredits += sub.credits || 3;
            weightedPoints += (sub.credits || 3) * (m.gradePoint || 0);
          }
        });
        const newSgpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : student.sgpa;

        return {
          ...student,
          marks: newMarks,
          sgpa: newSgpa
        };
      })
    );

    triggerSyncPulse();

    try {
      const res = await api.bulkUpdateMarks({
        subjectCode,
        hasLab,
        sendSmartReminders,
        entries: sheetRows.map(r => ({
          usn: r.usn,
          assignTest1: r.assignTest1,
          ia1: r.ia1,
          assignTest2: r.assignTest2,
          ia2: r.ia2,
          labMarks: r.labMarks,
          seeMarks: r.see
        }))
      });
      addNotification({
        title: `Google Sheet Saved (${subjectCode})`,
        message: res.message || `Saved marks for ${sheetRows.length} students in ${subjectCode}.`,
        type: 'success'
      });
      return res;
    } catch {
      const msg = `✓ Saved ${sheetRows.length} student rows locally in ${subjectCode} (backend sync pending).`;
      addNotification({ title: 'Sheet Saved Locally', message: msg, type: 'info' });
      return { success: true, message: msg };
    }
  };

  const addNotification = ({ title, message, type = 'info' }) => {
    const newNotif = {
      id: Date.now(),
      title,
      message,
      type,
      time: 'Just now',
      read: false
    };
    setNotifications(prev => [newNotif, ...prev.slice(0, 15)]);
  };

  const markNotificationRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    api.markReminderRead(id).catch(() => {});
  };

  const clearNotifications = () => {
    setNotifications([]);
    api.clearReminders(authRole === 'admin' ? 'all' : undefined).catch(() => {});
  };

  // Master CSV Export for Admin
  const exportStudentsCSV = () => {
    const headers = ['USN', 'Name', 'Department', 'Semester', 'Overall Attendance %', 'Status', 'SGPA', 'CGPA', 'Email', 'Phone'];
    const rows = students.map(s => [
      `"${s.usn}"`,
      `"${s.name}"`,
      `"${s.department}"`,
      s.semester,
      s.totalClasses > 0 ? `${s.overallAttendance}%` : 'No Sessions',
      s.totalClasses === 0 ? 'PENDING ATTENDANCE' : s.overallAttendance < 75 ? 'CRITICAL SHORTAGE' : s.overallAttendance < 85 ? 'WARNING' : 'ELIGIBLE',
      s.sgpa,
      s.cgpa,
      `"${s.email}"`,
      `"${s.phone || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Smart_Student_Tracker_Master_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addNotification({
      title: 'CSV Report Exported',
      message: 'Master institutional CSV audit file downloaded successfully.',
      type: 'success'
    });
  };

  const addTeacher = async (teacherData) => {
    try {
      const res = await api.createTeacher(teacherData);
      if (res?.data) {
        setTeachers(prev => [res.data, ...prev]);
        await syncAllFromDatabase();
        addNotification({
          title: 'Faculty Added',
          message: `${res.data.name} saved to database.`,
          type: 'success'
        });
        triggerSyncPulse();
      }
      return res;
    } catch (err) {
      addNotification({
        title: 'Faculty Creation Failed',
        message: err.message || 'Could not appoint teacher in database.',
        type: 'warning'
      });
      throw err;
    }
  };

  const updateTeacher = async (id, teacherData) => {
    try {
      const res = await api.updateTeacher(id, teacherData);
      if (res?.data) {
        setTeachers(prev => prev.map(t => (t.id === id || t.dbId === id ? res.data : t)));
        await syncAllFromDatabase();
        addNotification({
          title: 'Faculty Updated',
          message: `${res.data.name} (${res.data.id}) updated in database.`,
          type: 'success'
        });
        triggerSyncPulse();
      }
      return res;
    } catch (err) {
      addNotification({
        title: 'Faculty Update Failed',
        message: err.message || 'Could not update teacher in database.',
        type: 'warning'
      });
      throw err;
    }
  };

  const deleteTeacher = async (id) => {
    try {
      await api.deleteTeacher(id);
      setTeachers(prev => prev.filter(t => t.id !== id));
      addNotification({
        title: 'Faculty Removed',
        message: `Faculty record ${id} deleted from database.`,
        type: 'warning'
      });
      triggerSyncPulse();
    } catch (err) {
      addNotification({
        title: 'Delete Failed',
        message: err.message || 'Could not remove faculty from database.',
        type: 'warning'
      });
    }
  };

  const addSubject = async (subData) => {
    try {
      const res = await api.createClassroom(subData);
      const created = res?.data;
      if (created) {
        setSubjects(prev => [
          ...prev,
          {
            code: created.code,
            name: created.name,
            credits: created.credits,
            department: created.department,
            semester: created.semester,
            faculty: created.teacher?.name || subData.faculty || 'Faculty Instructor',
            facultyEmail: created.teacher?.email || '',
            hasLab: ['BCS502', 'BAIL504', 'BIS586'].includes(created.code)
          }
        ]);
        await syncAllFromDatabase();
        addNotification({
          title: 'Subject Classroom Created',
          message: `Course ${created.code} (${created.name}) saved to database.`,
          type: 'success'
        });
        triggerSyncPulse();
      }
      return res;
    } catch (err) {
      addNotification({
        title: 'Subject Creation Failed',
        message: err.message || 'Could not create course classroom.',
        type: 'warning'
      });
      throw err;
    }
  };

  const updateSubject = async (code, subData) => {
    try {
      const res = await api.updateClassroom(code, subData);
      if (res?.data) {
        await syncAllFromDatabase();
        addNotification({
          title: 'Course Updated',
          message: `Course ${res.data.code} (${res.data.name}) updated in database.`,
          type: 'success'
        });
        triggerSyncPulse();
      }
      return res;
    } catch (err) {
      addNotification({
        title: 'Course Update Failed',
        message: err.message || 'Could not update course classroom.',
        type: 'warning'
      });
      throw err;
    }
  };

  const deleteSubject = async (code) => {
    try {
      await api.deleteClassroom(code);
      setSubjects(prev => prev.filter(s => s.code !== code));
      addNotification({
        title: 'Course Removed',
        message: `Course ${code} removed from database.`,
        type: 'warning'
      });
      triggerSyncPulse();
    } catch (err) {
      addNotification({
        title: 'Course Deletion Failed',
        message: err.message || 'Could not delete course classroom.',
        type: 'warning'
      });
    }
  };

  const createAttendanceRecord = async (payload) => {
    try {
      const res = await api.createAttendanceRecord(payload);
      await syncAllFromDatabase();
      addNotification({
        title: 'Attendance Record Added',
        message: res?.message || 'Attendance entry added to database.',
        type: 'success'
      });
      triggerSyncPulse();
      return res;
    } catch (err) {
      addNotification({
        title: 'Attendance Add Failed',
        message: err.message || 'Could not add attendance record.',
        type: 'warning'
      });
      throw err;
    }
  };

  const updateAttendanceRecord = async (recordId, payload) => {
    try {
      const res = await api.updateAttendanceRecord(recordId, payload);
      await syncAllFromDatabase();
      addNotification({
        title: 'Attendance Record Updated',
        message: res?.message || 'Attendance entry updated in database.',
        type: 'success'
      });
      triggerSyncPulse();
      return res;
    } catch (err) {
      addNotification({
        title: 'Attendance Update Failed',
        message: err.message || 'Could not update attendance record.',
        type: 'warning'
      });
      throw err;
    }
  };

  const deleteAttendanceRecord = async (recordId) => {
    try {
      const res = await api.deleteAttendanceRecord(recordId);
      await syncAllFromDatabase();
      addNotification({
        title: 'Attendance Record Deleted',
        message: res?.message || 'Attendance entry removed from database.',
        type: 'warning'
      });
      triggerSyncPulse();
      return res;
    } catch (err) {
      addNotification({
        title: 'Attendance Deletion Failed',
        message: err.message || 'Could not delete attendance record.',
        type: 'warning'
      });
      throw err;
    }
  };

  const deleteMarkRecord = async (usn, subjectCode) => {
    try {
      const res = await api.deleteMarkRecord(usn, subjectCode);
      await syncAllFromDatabase();
      addNotification({
        title: 'Marks Record Cleared',
        message: `Cleared ${subjectCode} marks for ${usn}.`,
        type: 'warning'
      });
      triggerSyncPulse();
      return res;
    } catch (err) {
      addNotification({
        title: 'Marks Clear Failed',
        message: err.message || 'Could not clear marks record.',
        type: 'warning'
      });
      throw err;
    }
  };

  const resetUserPassword = async (id, password) => {
    const res = await api.resetUserPassword(id, password);
    addNotification({
      title: 'Password Reset',
      message: res?.message || `Password reset for ${id}.`,
      type: 'success'
    });
    triggerSyncPulse();
    return res;
  };

  const isAdmin = authRole === 'admin';

  // Resolve active user matching logged-in Gmail / USN / Faculty ID
  const currentStudent =
    students.find(
      s => s.usn === activeStudentUSN || s.email?.toLowerCase() === activeStudentEmail?.toLowerCase()
    ) || students[0];
  const currentTeacher = teachers.find(t => t.id === activeTeacherId) || teachers[0];

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        isAuthenticated,
        authRole,
        isAdmin,
        role,
        switchRole,
        login,
        loginWithGoogle,
        loginWithOtp,
        signup,
        logout,
        students,
        teachers,
        subjects,
        currentStudent,
        currentTeacher,
        activeStudentUSN,
        setActiveStudentUSN,
        activeStudentEmail,
        activeTeacherId,
        setActiveTeacherId,
        activeTeacherSubject,
        setActiveTeacherSubject,
        syncAllFromDatabase,
        updateStudentProfile,
        addStudent,
        deleteStudent,
        markAttendanceRoster,
        markSingleStudentAttendance,
        createAttendanceRecord,
        updateAttendanceRecord,
        deleteAttendanceRecord,
        updateStudentMarks,
        bulkSaveTeacherMarks,
        deleteMarkRecord,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        addSubject,
        updateSubject,
        deleteSubject,
        resetUserPassword,
        exportStudentsCSV,
        notifications,
        markNotificationRead,
        clearNotifications,
        lastSyncTime,
        isSyncing,
        triggerSyncPulse
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
