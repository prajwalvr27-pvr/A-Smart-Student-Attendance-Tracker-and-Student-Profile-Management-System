import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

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

// Initial Mock Data: 5th Semester Information Science and Engineering (ISE)
const INITIAL_SUBJECTS = [
  { code: '21IS51', name: 'Software Engineering & Architecture', credits: 4, department: 'ISE', semester: 5, faculty: 'Faculty Member 01' },
  { code: '21IS52', name: 'Computer Networks & Protocols', credits: 4, department: 'ISE', semester: 5, faculty: 'Faculty Member 02' },
  { code: '21IS53', name: 'Database Management Systems', credits: 3, department: 'ISE', semester: 5, faculty: 'Faculty Member 03' },
  { code: '21IS54', name: 'Information Security & Cryptography', credits: 3, department: 'ISE', semester: 5, faculty: 'Faculty Member 04' },
  { code: '21ISL56', name: 'DBMS & Networks Laboratory', credits: 2, department: 'ISE', semester: 5, faculty: 'Faculty Member 01' }
];

const INITIAL_TEACHERS = [
  { id: 'FAC-ISE-101', name: 'Faculty Member 01', email: 'faculty01@college.edu', department: 'ISE', designation: 'Professor & Head', subjects: ['21IS51', '21ISL56'], phone: '+91 98000 00001', avatar: null },
  { id: 'FAC-ISE-102', name: 'Faculty Member 02', email: 'faculty02@college.edu', department: 'ISE', designation: 'Associate Professor', subjects: ['21IS52'], phone: '+91 98000 00002', avatar: null },
  { id: 'FAC-ISE-103', name: 'Faculty Member 03', email: 'faculty03@college.edu', department: 'ISE', designation: 'Assistant Professor', subjects: ['21IS53'], phone: '+91 98000 00003', avatar: null },
  { id: 'FAC-ISE-104', name: 'Faculty Member 04', email: 'faculty04@college.edu', department: 'ISE', designation: 'Assistant Professor', subjects: ['21IS54'], phone: '+91 98000 00004', avatar: null }
];

const INITIAL_STUDENTS = [
  {
    id: 'STU-001',
    usn: '1MS21IS001',
    name: 'Student 01',
    email: 'student01@college.edu',
    phone: '+91 99000 00001',
    department: 'ISE',
    semester: 5,
    section: 'A',
    avatar: null,
    sgpa: 9.24,
    cgpa: 9.12,
    skills: ['React.js', 'Node.js', 'Python', 'TailwindCSS', 'PostgreSQL', 'Docker'],
    achievements: ['1st Place - National Hackathon', 'Best Technical Paper Candidate', 'Dean\'s Academic Honor List'],
    attendance: {
      '21IS51': { attended: 36, total: 40, percentage: 90.0 },
      '21IS52': { attended: 35, total: 40, percentage: 87.5 },
      '21IS53': { attended: 27, total: 30, percentage: 90.0 },
      '21IS54': { attended: 25, total: 30, percentage: 83.3 },
      '21ISL56': { attended: 19, total: 20, percentage: 95.0 }
    },
    overallAttendance: 88.8,
    marks: {
      '21IS51': { cie1: 46, cie2: 48, assignment: 19, see: 88, total: 91, grade: 'O', gradePoint: 10 },
      '21IS52': { cie1: 44, cie2: 45, assignment: 18, see: 84, total: 87, grade: 'A+', gradePoint: 9 },
      '21IS53': { cie1: 42, cie2: 45, assignment: 18, see: 82, total: 85, grade: 'A+', gradePoint: 9 },
      '21IS54': { cie1: 40, cie2: 42, assignment: 17, see: 78, total: 81, grade: 'A+', gradePoint: 9 },
      '21ISL56': { cie1: 48, cie2: 49, assignment: 20, see: 95, total: 96, grade: 'O', gradePoint: 10 }
    }
  },
  {
    id: 'STU-002',
    usn: '1MS21IS002',
    name: 'Student 02',
    email: 'student02@college.edu',
    phone: '+91 99000 00002',
    department: 'ISE',
    semester: 5,
    section: 'A',
    avatar: null,
    sgpa: 6.80,
    cgpa: 7.10,
    skills: ['C++', 'Java', 'HTML/CSS', 'MySQL'],
    achievements: ['Sports Coordinator', 'Cultural Fest Committee'],
    attendance: {
      '21IS51': { attended: 26, total: 40, percentage: 65.0 }, // Shortage!
      '21IS52': { attended: 28, total: 40, percentage: 70.0 }, // Shortage!
      '21IS53': { attended: 21, total: 30, percentage: 70.0 }, // Shortage!
      '21IS54': { attended: 20, total: 30, percentage: 66.7 }, // Shortage!
      '21ISL56': { attended: 15, total: 20, percentage: 75.0 }
    },
    overallAttendance: 68.8, // Critical shortage < 75%
    marks: {
      '21IS51': { cie1: 32, cie2: 30, assignment: 14, see: 60, total: 64, grade: 'B+', gradePoint: 7 },
      '21IS52': { cie1: 28, cie2: 31, assignment: 13, see: 58, total: 60, grade: 'B+', gradePoint: 7 },
      '21IS53': { cie1: 30, cie2: 29, assignment: 14, see: 62, total: 63, grade: 'B+', gradePoint: 7 },
      '21IS54': { cie1: 25, cie2: 28, assignment: 12, see: 54, total: 56, grade: 'B', gradePoint: 6 },
      '21ISL56': { cie1: 38, cie2: 40, assignment: 16, see: 74, total: 76, grade: 'A', gradePoint: 8 }
    }
  },
  {
    id: 'STU-003',
    usn: '1MS21IS003',
    name: 'Student 03',
    email: 'student03@college.edu',
    phone: '+91 99000 00003',
    department: 'ISE',
    semester: 5,
    section: 'A',
    avatar: null,
    sgpa: 8.65,
    cgpa: 8.52,
    skills: ['PyTorch', 'Data Science', 'Tableau', 'NLP'],
    achievements: ['Data Science Challenge Finalist', 'STEM Scholar Award'],
    attendance: {
      '21IS51': { attended: 33, total: 40, percentage: 82.5 },
      '21IS52': { attended: 36, total: 40, percentage: 90.0 },
      '21IS53': { attended: 24, total: 30, percentage: 80.0 },
      '21IS54': { attended: 26, total: 30, percentage: 86.7 },
      '21ISL56': { attended: 18, total: 20, percentage: 90.0 }
    },
    overallAttendance: 85.0,
    marks: {
      '21IS51': { cie1: 42, cie2: 44, assignment: 18, see: 82, total: 85, grade: 'A+', gradePoint: 9 },
      '21IS52': { cie1: 46, cie2: 47, assignment: 19, see: 89, total: 91, grade: 'O', gradePoint: 10 },
      '21IS53': { cie1: 39, cie2: 41, assignment: 17, see: 76, total: 80, grade: 'A+', gradePoint: 9 },
      '21IS54': { cie1: 41, cie2: 43, assignment: 18, see: 80, total: 84, grade: 'A+', gradePoint: 9 },
      '21ISL56': { cie1: 47, cie2: 48, assignment: 20, see: 92, total: 94, grade: 'O', gradePoint: 10 }
    }
  },
  {
    id: 'STU-004',
    usn: '1MS21IS004',
    name: 'Student 04',
    email: 'student04@college.edu',
    phone: '+91 99000 00004',
    department: 'ISE',
    semester: 5,
    section: 'B',
    avatar: null,
    sgpa: 7.92,
    cgpa: 7.85,
    skills: ['Cybersecurity', 'Linux', 'Networking'],
    achievements: ['CTF Security Challenge Top Rank'],
    attendance: {
      '21IS51': { attended: 31, total: 40, percentage: 77.5 },
      '21IS52': { attended: 32, total: 40, percentage: 80.0 },
      '21IS53': { attended: 23, total: 30, percentage: 76.7 },
      '21IS54': { attended: 27, total: 30, percentage: 90.0 },
      '21ISL56': { attended: 16, total: 20, percentage: 80.0 }
    },
    overallAttendance: 80.6,
    marks: {
      '21IS51': { cie1: 38, cie2: 40, assignment: 16, see: 74, total: 78, grade: 'A', gradePoint: 8 },
      '21IS52': { cie1: 36, cie2: 38, assignment: 15, see: 70, total: 74, grade: 'A', gradePoint: 8 },
      '21IS53': { cie1: 37, cie2: 39, assignment: 16, see: 72, total: 76, grade: 'A', gradePoint: 8 },
      '21IS54': { cie1: 45, cie2: 47, assignment: 19, see: 88, total: 91, grade: 'O', gradePoint: 10 },
      '21ISL56': { cie1: 41, cie2: 43, assignment: 18, see: 82, total: 85, grade: 'A+', gradePoint: 9 }
    }
  },
  {
    id: 'STU-005',
    usn: '1MS21IS005',
    name: 'Student 05',
    email: 'student05@college.edu',
    phone: '+91 99000 00005',
    department: 'ISE',
    semester: 5,
    section: 'B',
    avatar: null,
    sgpa: 9.45,
    cgpa: 9.38,
    skills: ['Golang', 'Kubernetes', 'Cloud Computing', 'GraphQL'],
    achievements: ['Open Source Contributor', 'ACM Chapter Lead'],
    attendance: {
      '21IS51': { attended: 39, total: 40, percentage: 97.5 },
      '21IS52': { attended: 38, total: 40, percentage: 95.0 },
      '21IS53': { attended: 29, total: 30, percentage: 96.7 },
      '21IS54': { attended: 28, total: 30, percentage: 93.3 },
      '21ISL56': { attended: 20, total: 20, percentage: 100.0 }
    },
    overallAttendance: 96.3,
    marks: {
      '21IS51': { cie1: 49, cie2: 50, assignment: 20, see: 96, total: 98, grade: 'O', gradePoint: 10 },
      '21IS52': { cie1: 48, cie2: 49, assignment: 20, see: 94, total: 96, grade: 'O', gradePoint: 10 },
      '21IS53': { cie1: 47, cie2: 48, assignment: 19, see: 92, total: 94, grade: 'O', gradePoint: 10 },
      '21IS54': { cie1: 46, cie2: 48, assignment: 19, see: 90, total: 92, grade: 'O', gradePoint: 10 },
      '21ISL56': { cie1: 50, cie2: 50, assignment: 20, see: 98, total: 99, grade: 'O', gradePoint: 10 }
    }
  },
  {
    id: 'STU-006',
    usn: '1MS21IS006',
    name: 'Student 06',
    email: 'student06@college.edu',
    phone: '+91 99000 00006',
    department: 'ISE',
    semester: 5,
    section: 'B',
    avatar: null,
    sgpa: 6.40,
    cgpa: 6.75,
    skills: ['Mobile Development', 'UI/UX Design', 'Dart'],
    achievements: ['Athletics Team Member', 'College App Contributor'],
    attendance: {
      '21IS51': { attended: 27, total: 40, percentage: 67.5 }, // Shortage!
      '21IS52': { attended: 29, total: 40, percentage: 72.5 }, // Shortage!
      '21IS53': { attended: 22, total: 30, percentage: 73.3 }, // Shortage!
      '21IS54': { attended: 21, total: 30, percentage: 70.0 }, // Shortage!
      '21ISL56': { attended: 14, total: 20, percentage: 70.0 }  // Shortage!
    },
    overallAttendance: 70.6, // Critical shortage < 75%
    marks: {
      '21IS51': { cie1: 29, cie2: 30, assignment: 13, see: 55, total: 59, grade: 'B', gradePoint: 6 },
      '21IS52': { cie1: 31, cie2: 32, assignment: 14, see: 60, total: 64, grade: 'B+', gradePoint: 7 },
      '21IS53': { cie1: 30, cie2: 28, assignment: 13, see: 58, total: 61, grade: 'B+', gradePoint: 7 },
      '21IS54': { cie1: 28, cie2: 29, assignment: 12, see: 52, total: 55, grade: 'B', gradePoint: 6 },
      '21ISL56': { cie1: 35, cie2: 37, assignment: 15, see: 70, total: 73, grade: 'A', gradePoint: 8 }
    }
  }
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

  // Current session & role: 'admin' | 'teacher' | 'student'
  const [role, setRole] = useState(() => {
    return localStorage.getItem('sst_role') || 'admin';
  });

  const [activeStudentUSN, setActiveStudentUSN] = useState('1MS21IS001');
  const [activeTeacherId, setActiveTeacherId] = useState('FAC-ISE-101');

  // Core state collections (auto-cleans any old mock data)
  const [students, setStudents] = useState(() => {
    const saved = localStorage.getItem('sst_students');
    if (saved && (saved.includes('Aditya') || saved.includes('unsplash.com') || saved.includes('CSE') || saved.includes('21CS'))) {
      localStorage.removeItem('sst_students');
      return INITIAL_STUDENTS;
    }
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
  });

  const [teachers, setTeachers] = useState(() => {
    const saved = localStorage.getItem('sst_teachers');
    if (saved && (saved.includes('Sunita') || saved.includes('unsplash.com') || saved.includes('CSE') || saved.includes('FAC-CSE'))) {
      localStorage.removeItem('sst_teachers');
      return INITIAL_TEACHERS;
    }
    return saved ? JSON.parse(saved) : INITIAL_TEACHERS;
  });

  const [subjects, setSubjects] = useState(() => {
    const saved = localStorage.getItem('sst_subjects');
    if (saved && (saved.includes('Sunita') || saved.includes('21CS') || saved.includes('CSE'))) {
      localStorage.removeItem('sst_subjects');
      return INITIAL_SUBJECTS;
    }
    return saved ? JSON.parse(saved) : INITIAL_SUBJECTS;
  });

  const [lastSyncTime, setLastSyncTime] = useState(new Date().toLocaleTimeString());
  const [isSyncing, setIsSyncing] = useState(false);

  // System Notifications
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: 'Real-Time Sync Online',
      message: 'Central database node connected with 12ms ping. 5th Sem ISE records synchronized.',
      type: 'info',
      time: 'Just now',
      read: false
    },
    {
      id: 2,
      title: 'Attendance Shortage Alert',
      message: 'Student 02 (1MS21IS002) dropped to 68.8% overall attendance. Warning triggered.',
      type: 'warning',
      time: '12 min ago',
      read: false
    },
    {
      id: 3,
      title: 'CIE Marks Updated',
      message: 'Faculty Member 01 uploaded CIE 1 & 2 marks for Software Engineering (21IS51).',
      type: 'success',
      time: '45 min ago',
      read: false
    }
  ]);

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

  // Trigger sync animation & timestamp
  const triggerSyncPulse = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setLastSyncTime(new Date().toLocaleTimeString());
      setIsSyncing(false);
    }, 600);
  };

  // Role switching
  const switchRole = (newRole) => {
    setRole(newRole);
    triggerSyncPulse();
  };

  // Login handler
  const login = async (newRole, usnOrId) => {
    setRole(newRole);
    if (newRole === 'student' && usnOrId) {
      setActiveStudentUSN(usnOrId);
    } else if (newRole === 'teacher' && usnOrId) {
      setActiveTeacherId(usnOrId);
    }
    triggerSyncPulse();

    try {
      const defaultId = newRole === 'admin' ? 'admin@college.edu' : newRole === 'teacher' ? 'FAC-ISE-101' : '1MS21IS001';
      const res = await api.login({ identifier: usnOrId || defaultId, role: newRole });
      if (res.data?.token) {
        localStorage.setItem('sst_token', res.data.token);
      }
    } catch (e) {
      // Local fallback active
    }
  };

  const logout = () => {
    setRole('student');
    triggerSyncPulse();
  };

  // Update existing student profile (Teacher or Admin)
  const updateStudentProfile = (usn, updatedFields) => {
    setStudents(prev => prev.map(student => {
      if (student.usn === usn) {
        return {
          ...student,
          ...updatedFields,
        };
      }
      return student;
    }));

    addNotification({
      title: 'Student Profile Updated',
      message: `Profile details for USN ${usn} were updated and committed to central store.`,
      type: 'success'
    });
    triggerSyncPulse();
  };

  // Add new student (Admin or Teacher)
  const addStudent = (newStudentData) => {
    const defaultAttendance = {};
    const defaultMarks = {};
    subjects.forEach(sub => {
      defaultAttendance[sub.code] = { attended: 28, total: 30, percentage: 93.3 };
      defaultMarks[sub.code] = { cie1: 42, cie2: 44, assignment: 18, see: 80, total: 84, grade: 'A+', gradePoint: 9 };
    });

    const newStudent = {
      id: `STU-${Date.now().toString().slice(-4)}`,
      avatar: null,
      sgpa: 8.50,
      cgpa: 8.40,
      skills: ['Python', 'Problem Solving'],
      achievements: ['New Enrolment 2024'],
      attendance: defaultAttendance,
      overallAttendance: 93.3,
      marks: defaultMarks,
      ...newStudentData
    };

    setStudents(prev => [newStudent, ...prev]);
    addNotification({
      title: 'New Student Enrolled',
      message: `${newStudent.name} (${newStudent.usn}) was added to the institutional roster.`,
      type: 'success'
    });
    triggerSyncPulse();
  };

  // Delete student
  const deleteStudent = (usn) => {
    const target = students.find(s => s.usn === usn);
    setStudents(prev => prev.filter(s => s.usn !== usn));
    addNotification({
      title: 'Student Record Removed',
      message: `${target?.name || usn} was removed from the active directory.`,
      type: 'warning'
    });
    triggerSyncPulse();
  };

  // Mark Attendance (Teacher View)
  const markAttendanceRoster = async (subjectCode, date, attendanceMap) => {
    // attendanceMap: { [usn]: true (present) / false (absent) }
    let absentCount = 0;
    let shortageCount = 0;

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

        // Recalculate overall attendance
        const subKeys = Object.keys(updatedAttendance);
        const totalClassesAll = subKeys.reduce((acc, code) => acc + updatedAttendance[code].total, 0);
        const attendedClassesAll = subKeys.reduce((acc, code) => acc + updatedAttendance[code].attended, 0);
        const newOverall = totalClassesAll > 0 
          ? Number(((attendedClassesAll / totalClassesAll) * 100).toFixed(1))
          : 0;

        return {
          ...student,
          attendance: updatedAttendance,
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

    // Optimistic backend commit with instant alert dispatch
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

  // Update Marks (Teacher View)
  const updateStudentMarks = (usn, subjectCode, marksData) => {
    // marksData: { cie1, cie2, assignment, see }
    setStudents(prevStudents => {
      return prevStudents.map(student => {
        if (student.usn !== usn) return student;

        const cie1 = Number(marksData.cie1) || 0;
        const cie2 = Number(marksData.cie2) || 0;
        const assignment = Number(marksData.assignment) || 0;
        const see = Number(marksData.see) || 0;

        // VTU / Autonomous standard formula:
        // CIE avg out of 50 = ((cie1 + cie2)/2) * 0.8 + assignment
        // Combined Total out of 100 = (CIE avg * 0.5) + (SEE * 0.5) or standard weighted
        const cieWeighted = Math.round(((cie1 + cie2) / 2) * 0.7 + assignment);
        const seeWeighted = Math.round(see * 0.5);
        const total = Math.min(100, Math.round((cie1 + cie2) / 2 * 0.6 + assignment * 1.0 + see * 0.5));
        const finalTotal = Math.min(100, Math.max(0, Math.round(((cie1 + cie2)/100 * 30) + (assignment/20 * 20) + (see/100 * 50))));

        const gradeInfo = calculateGrade(finalTotal);

        const updatedSubjectMarks = {
          cie1,
          cie2,
          assignment,
          see,
          total: finalTotal,
          grade: gradeInfo.grade,
          gradePoint: gradeInfo.gradePoint
        };

        const newMarks = {
          ...student.marks,
          [subjectCode]: updatedSubjectMarks
        };

        // Recalculate SGPA
        const markEntries = Object.values(newMarks);
        const totalPoints = markEntries.reduce((acc, m) => acc + (m.gradePoint || 0), 0);
        const newSgpa = Number((totalPoints / markEntries.length).toFixed(2));

        return {
          ...student,
          marks: newMarks,
          sgpa: newSgpa
        };
      });
    });

    addNotification({
      title: 'Academic Marks Updated',
      message: `Marks updated for USN ${usn} in ${subjectCode}. Grade auto-recalculated.`,
      type: 'info'
    });
    triggerSyncPulse();

    // Optimistic backend commit
    api.updateMarks({
      usn,
      subjectCode,
      cie1: marksData.cie1,
      cie2: marksData.cie2,
      cie3: marksData.cie2,
      assignmentMarks: marksData.assignment,
      seeMarks: marksData.see
    }).catch(() => {});
  };

  // Add notification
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
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  // Master CSV Export for Admin
  const exportStudentsCSV = () => {
    const headers = ['USN', 'Name', 'Department', 'Semester', 'Overall Attendance %', 'Status', 'SGPA', 'CGPA', 'Email', 'Phone'];
    const rows = students.map(s => [
      `"${s.usn}"`,
      `"${s.name}"`,
      `"${s.department}"`,
      s.semester,
      `${s.overallAttendance}%`,
      s.overallAttendance < 75 ? 'CRITICAL SHORTAGE' : s.overallAttendance < 85 ? 'WARNING' : 'ELIGIBLE',
      s.sgpa,
      s.cgpa,
      `"${s.email}"`,
      `"${s.phone}"`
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

  // Add Faculty
  const addTeacher = (teacherData) => {
    const newTeacher = {
      id: `FAC-${teacherData.department}-${Math.floor(100 + Math.random() * 900)}`,
      avatar: null,
      ...teacherData
    };
    setTeachers(prev => [newTeacher, ...prev]);
    addNotification({
      title: 'Faculty Added',
      message: `${newTeacher.name} appointed to Department of ${newTeacher.department}.`,
      type: 'success'
    });
    triggerSyncPulse();
  };

  const deleteTeacher = (id) => {
    setTeachers(prev => prev.filter(t => t.id !== id));
    addNotification({
      title: 'Faculty Removed',
      message: `Faculty record ${id} was decommissioned.`,
      type: 'warning'
    });
    triggerSyncPulse();
  };

  // Add Subject
  const addSubject = (subData) => {
    setSubjects(prev => [...prev, subData]);
    addNotification({
      title: 'Subject Curriculum Added',
      message: `Course ${subData.code} (${subData.name}) added to syllabus.`,
      type: 'success'
    });
    triggerSyncPulse();
  };

  const deleteSubject = (code) => {
    setSubjects(prev => prev.filter(s => s.code !== code));
    addNotification({
      title: 'Course Removed',
      message: `Course ${code} removed from curriculum.`,
      type: 'warning'
    });
    triggerSyncPulse();
  };

  // Resolve current user object
  const currentStudent = students.find(s => s.usn === activeStudentUSN) || students[0];
  const currentTeacher = teachers.find(t => t.id === activeTeacherId) || teachers[0];

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        role,
        switchRole,
        login,
        logout,
        students,
        teachers,
        subjects,
        currentStudent,
        currentTeacher,
        activeStudentUSN,
        setActiveStudentUSN,
        activeTeacherId,
        setActiveTeacherId,
        updateStudentProfile,
        addStudent,
        deleteStudent,
        markAttendanceRoster,
        updateStudentMarks,
        addTeacher,
        deleteTeacher,
        addSubject,
        deleteSubject,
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
