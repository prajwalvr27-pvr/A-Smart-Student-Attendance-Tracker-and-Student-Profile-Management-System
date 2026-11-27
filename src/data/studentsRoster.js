// Complete Verified Student Roster (4SU24CS001 - 4SU24CS053, skipping 004 per official sheet)
// USN last 2 digits strictly match the 4th and 5th characters of each student's @sdmit.in Gmail address.
// Curriculum: 5th Semester CSE (VTU 2022 Scheme) — 8 Subjects
// Zero predefined marks, attendance, or synthetic records: all academic data comes live from SQLite.

export const SUBJECT_LIST = [
  { code: 'BCS501', name: 'Software Engineering & Project Management', credits: 4, department: 'CSE', semester: 5, faculty: 'Faculty Member 01', facultyEmail: 'faculty01@sdmit.in', hasLab: false },
  { code: 'BCS502', name: 'Computer Networks', credits: 4, department: 'CSE', semester: 5, faculty: 'Faculty Member 02', facultyEmail: 'faculty02@sdmit.in', hasLab: true },
  { code: 'BCS503', name: 'Theory of Computation', credits: 4, department: 'CSE', semester: 5, faculty: 'Faculty Member 03', facultyEmail: 'faculty03@sdmit.in', hasLab: false },
  { code: 'BAIL504', name: 'Data Visualization Lab', credits: 1, department: 'CSE', semester: 5, faculty: 'Faculty Member 04', facultyEmail: 'faculty04@sdmit.in', hasLab: true },
  { code: 'BCS515B', name: 'Artificial Intelligence', credits: 3, department: 'CSE', semester: 5, faculty: 'Faculty Member 03', facultyEmail: 'faculty03@sdmit.in', hasLab: false },
  { code: 'BIS586', name: 'Mini Project', credits: 2, department: 'CSE', semester: 5, faculty: 'Faculty Member 01', facultyEmail: 'faculty01@sdmit.in', hasLab: true },
  { code: 'BRMK557', name: 'Research Methodology and IPR', credits: 3, department: 'CSE', semester: 5, faculty: 'Faculty Member 02', facultyEmail: 'faculty02@sdmit.in', hasLab: false },
  { code: 'BCS508', name: 'Environmental Studies and E-waste Management', credits: 1, department: 'CSE', semester: 5, faculty: 'Faculty Member 04', facultyEmail: 'faculty04@sdmit.in', hasLab: false }
];

export const STUDENT_RAW_ENTRIES = [
  { roll: '01', usn: '4SU24CS001', name: 'Abhijith K.G', email: '24c01@sdmit.in' },
  { roll: '02', usn: '4SU24CS002', name: 'Adeesh Subhas Nayak', email: '24c02@sdmit.in' },
  { roll: '03', usn: '4SU24CS003', name: 'Advitha H.R.', email: '24c03@sdmit.in' },
  // Note: 4SU24CS004 is skipped on the official sheet
  { roll: '05', usn: '4SU24CS005', name: 'Anvitha S. Shetty', email: '24c05@sdmit.in' },
  { roll: '06', usn: '4SU24CS006', name: 'Apeksha Jain', email: '24c06@sdmit.in' },
  { roll: '07', usn: '4SU24CS007', name: 'Apoorva H.D', email: '24c07@sdmit.in' },
  { roll: '08', usn: '4SU24CS008', name: 'Aryan Rao', email: '24c08@sdmit.in' },
  { roll: '09', usn: '4SU24CS009', name: 'B.K. Varsha', email: '24c09@sdmit.in' },
  { roll: '10', usn: '4SU24CS010', name: 'Chiranthan Nayaka', email: '24c10@sdmit.in' },
  { roll: '11', usn: '4SU24CS011', name: 'Gokul K.S', email: '24c11@sdmit.in' },
  { roll: '12', usn: '4SU24CS012', name: 'H.K. Yashwanth', email: '24c12@sdmit.in' },
  { roll: '13', usn: '4SU24CS013', name: 'Jeevan P', email: '24c13@sdmit.in' },
  { roll: '14', usn: '4SU24CS014', name: 'Jeevitha B.K.', email: '24c14@sdmit.in' },
  { roll: '15', usn: '4SU24CS015', name: 'Jyothi Somaling B.', email: '24c15@sdmit.in' },
  { roll: '16', usn: '4SU24CS016', name: 'Kavana R. Panday', email: '24c16@sdmit.in' },
  { roll: '17', usn: '4SU24CS017', name: 'Madhura Ram', email: '24c17@sdmit.in' },
  { roll: '18', usn: '4SU24CS018', name: 'Mallikarjuna K.R.', email: '24c18@sdmit.in' },
  { roll: '19', usn: '4SU24CS019', name: 'Manikantha G.N.', email: '24c19@sdmit.in' },
  { roll: '20', usn: '4SU24CS020', name: 'Manoj S.', email: '24c20@sdmit.in' },
  { roll: '21', usn: '4SU24CS021', name: 'Monika U.N', email: '24c21@sdmit.in' },
  { roll: '22', usn: '4SU24CS022', name: 'Nandita C. Shet', email: '24c22@sdmit.in' },
  { roll: '23', usn: '4SU24CS023', name: 'Navaneeth', email: '24c23@sdmit.in' },
  { roll: '24', usn: '4SU24CS024', name: 'Nikhel S. Patil', email: '24c24@sdmit.in' },
  { roll: '25', usn: '4SU24CS025', name: 'Padmapriya', email: '24c25@sdmit.in' },
  { roll: '26', usn: '4SU24CS026', name: 'Parikshit Y B', email: '24c26@sdmit.in' },
  { roll: '27', usn: '4SU24CS027', name: 'Prajwal V.R', email: '24c27@sdmit.in' },
  { roll: '28', usn: '4SU24CS028', name: 'Pranamya', email: '24c28@sdmit.in' },
  { roll: '29', usn: '4SU24CS029', name: 'Prathiksha A.S.', email: '24c29@sdmit.in' },
  { roll: '30', usn: '4SU24CS030', name: 'Priya M.', email: '24c30@sdmit.in' },
  { roll: '31', usn: '4SU24CS031', name: 'Rishi Santhosh G.', email: '24c31@sdmit.in' },
  { roll: '32', usn: '4SU24CS032', name: 'Riyan Raaz', email: '24c32@sdmit.in' },
  { roll: '33', usn: '4SU24CS033', name: 'Sagar K.R.', email: '24c33@sdmit.in' },
  { roll: '34', usn: '4SU24CS034', name: 'Sahana H', email: '24c34@sdmit.in' },
  { roll: '35', usn: '4SU24CS035', name: 'Samyakth M. Jain', email: '24c35@sdmit.in' },
  { roll: '36', usn: '4SU24CS036', name: 'Sanjana N.S.', email: '24c36@sdmit.in' },
  { roll: '37', usn: '4SU24CS037', name: 'Santhosh K.P.', email: '24c37@sdmit.in' },
  { roll: '38', usn: '4SU24CS038', name: 'Shravya K.S.', email: '24c38@sdmit.in' },
  { roll: '39', usn: '4SU24CS039', name: 'Shreekrishna G. Bhat', email: '24c39@sdmit.in' },
  { roll: '40', usn: '4SU24CS040', name: 'Shreeram R. Shetty', email: '24c40@sdmit.in' },
  { roll: '41', usn: '4SU24CS041', name: 'Shreesha H.S.', email: '24c41@sdmit.in' },
  { roll: '42', usn: '4SU24CS042', name: 'Shreya R. Hegde', email: '24c42@sdmit.in' },
  { roll: '43', usn: '4SU24CS043', name: 'Shreyas S Gowda', email: '24c43@sdmit.in' },
  { roll: '44', usn: '4SU24CS044', name: 'Shrinivas Rao', email: '24c44@sdmit.in' },
  { roll: '45', usn: '4SU24CS045', name: 'Srujana K.G.', email: '24c45@sdmit.in' },
  { roll: '46', usn: '4SU24CS046', name: 'Sukhi A.S.', email: '24c46@sdmit.in' },
  { roll: '47', usn: '4SU24CS047', name: 'Teja Bhardwaj M.K', email: '24c47@sdmit.in' },
  { roll: '48', usn: '4SU24CS048', name: 'Thripada V.A', email: '24c48@sdmit.in' },
  { roll: '49', usn: '4SU24CS049', name: 'Udith Kumar', email: '24c49@sdmit.in' },
  { roll: '50', usn: '4SU24CS050', name: 'Veera M.L', email: '24c50@sdmit.in' },
  { roll: '51', usn: '4SU24CS051', name: 'Vijay', email: '24c51@sdmit.in' },
  { roll: '52', usn: '4SU24CS052', name: 'Vivek M. Mudler', email: '24c52@sdmit.in' },
  { roll: '53', usn: '4SU24CS053', name: 'Yashwanth S.', email: '24c53@sdmit.in' }
];

// Verify USN last 2 digits match Gmail 4th and 5th characters
export function verifyUsnGmailMatch(usn, email) {
  if (!usn || !email) return false;
  return usn.slice(-2) === email.slice(3, 5);
}

function computeGradeFromTotal(totalMarks) {
  if (totalMarks >= 90) return { grade: 'O', gradePoint: 10, status: 'Outstanding' };
  if (totalMarks >= 80) return { grade: 'A+', gradePoint: 9, status: 'Excellent' };
  if (totalMarks >= 70) return { grade: 'A', gradePoint: 8, status: 'Very Good' };
  if (totalMarks >= 60) return { grade: 'B+', gradePoint: 7, status: 'Good' };
  if (totalMarks >= 50) return { grade: 'B', gradePoint: 6, status: 'Above Average' };
  if (totalMarks >= 40) return { grade: 'C', gradePoint: 5, status: 'Pass' };
  return { grade: 'F', gradePoint: 0, status: 'Fail' };
}

/**
 * Shared Academic Sheet Marks & VTU Eligibility Evaluator
 * - 1st Assignment Test (25) + 2nd Assignment Test (25) = Sum of 2 Assignment Tests (50) -> Avg (25, min 10/25)
 * - 1st IA (25) + 2nd IA (25) = Sum of 2 IAs (50) -> Avg (25, min 10/25)
 * - Avg of Both Sums = (AssignSum + IASum) / 2 out of 50 (min 20/50 for External Exam eligibility)
 * - Lab (50, if subject includes Lab): combined with Avg of Both Sums into 50-mark Total Internal
 * - Attendance < 75% (when attendanceTotal > 0): Barred from taking Tests & External Exams
 */
export function evaluateSubjectMarks({
  assignTest1 = 0,
  ia1 = 0,
  assignTest2 = 0,
  ia2 = 0,
  labMarks = 0,
  see = 0,
  hasLab = false,
  attendancePercentage = null,
  attendanceTotal = 0
}) {
  const clamp = (v, min, max) => Math.min(max, Math.max(min, Number(v) || 0));

  const a1 = clamp(assignTest1, 0, 25);
  const i1 = clamp(ia1, 0, 25);
  const a2 = clamp(assignTest2, 0, 25);
  const i2 = clamp(ia2, 0, 25);
  const lab = hasLab ? clamp(labMarks, 0, 50) : 0;
  const seeVal = clamp(see, 0, 100);

  const assignSum = Number((a1 + a2).toFixed(1));
  const iaSum = Number((i1 + i2).toFixed(1));
  const assignAvg = Number((assignSum / 2).toFixed(1));
  const iaAvg = Number((iaSum / 2).toFixed(1));
  const bothAvg = Number(((assignSum + iaSum) / 2).toFixed(1));

  let internalTotal;
  if (hasLab) {
    internalTotal = (assignSum + iaSum) > 0
      ? Math.min(50, Math.round((bothAvg + lab) / 2))
      : Math.min(50, Math.round(lab));
  } else {
    internalTotal = Math.min(50, Math.round(bothAvg));
  }

  const hasAttendanceData = Number(attendanceTotal) > 0;
  const attPct = hasAttendanceData ? Number(attendancePercentage ?? 0) : null;
  const isAttendanceEligible = !hasAttendanceData || attPct >= 75;
  const isAssignAvgMet = assignAvg >= 10;
  const isIaAvgMet = iaAvg >= 10;
  const isBothAvgMet = bothAvg >= 20;
  const isInternalMet = internalTotal >= 20;
  const hasMarksData = a1 > 0 || i1 > 0 || a2 > 0 || i2 > 0 || lab > 0 || seeVal > 0;

  const isEligibleForTests = isAttendanceEligible;
  const isEligible = isAttendanceEligible && isAssignAvgMet && isIaAvgMet && isBothAvgMet && isInternalMet;

  const eligibilityReasons = [];
  if (!isAttendanceEligible) eligibilityReasons.push(`Attendance ${attPct}% < 75% (Barred from Tests & Exams)`);
  if (hasMarksData && !isAssignAvgMet) eligibilityReasons.push(`Assignment Avg ${assignAvg}/25 < 10/25`);
  if (hasMarksData && !isIaAvgMet) eligibilityReasons.push(`IA Avg ${iaAvg}/25 < 10/25`);
  if (hasMarksData && !isBothAvgMet) eligibilityReasons.push(`Avg of Sums ${bothAvg}/50 < 20/50`);
  if (hasMarksData && !isInternalMet) eligibilityReasons.push(`Total Internal ${internalTotal}/50 < 20/50`);

  const finalTotal = Math.min(100, Math.max(0, Math.round(internalTotal + (seeVal * 0.5))));
  const gradeInfo = hasMarksData
    ? computeGradeFromTotal(finalTotal)
    : { grade: '—', gradePoint: 0, status: 'Pending' };

  return {
    hasMarksData,
    assignTest1: a1,
    ia1: i1,
    assignTest2: a2,
    ia2: i2,
    labMarks: lab,
    hasLab: Boolean(hasLab),
    assignSum,
    iaSum,
    assignAvg,
    iaAvg,
    bothAvg,
    internalTotal,
    see: seeVal,
    total: finalTotal,
    grade: gradeInfo.grade,
    gradePoint: gradeInfo.gradePoint,
    // Legacy compatibility fields scaled cleanly from real numbers
    unitTest1: a1,
    unitTest2: a2,
    cie1: Math.min(50, Math.round(i1 * 2)),
    cie2: Math.min(50, Math.round(i2 * 2)),
    cie3: Math.min(50, Math.round(i2 * 2)),
    assignment: Math.min(20, Math.round((assignSum / 50) * 20)),
    // Eligibility indicators
    hasAttendanceData,
    attendancePercentage: attPct,
    isAttendanceEligible,
    isAssignAvgMet,
    isIaAvgMet,
    isBothAvgMet,
    isInternalMet,
    isEligibleForTests,
    isEligible,
    eligibilityReasons
  };
}

// Build clean initial student identities (zero predefined marks, attendance, or fake activities)
export function buildInitialStudents() {
  return STUDENT_RAW_ENTRIES.map((entry) => {
    const rollNum = Number(entry.roll);
    return {
      id: `STU-${entry.roll}`,
      usn: entry.usn,
      name: entry.name,
      email: entry.email,
      phone: '',
      department: 'CSE',
      semester: 5,
      section: rollNum <= 27 ? 'A' : 'B',
      avatar: null,
      sgpa: 0,
      cgpa: 0,
      skills: [],
      achievements: [],
      activities: [],
      attendance: {},
      attendanceHistory: [],
      overallAttendance: 0,
      totalClasses: 0,
      attendedClasses: 0,
      marks: {}
    };
  });
}

export const INITIAL_STUDENTS = buildInitialStudents();
