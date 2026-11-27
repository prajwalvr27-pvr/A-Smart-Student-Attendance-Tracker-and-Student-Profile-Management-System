export const computeGrade = (totalMarks) => {
  if (totalMarks >= 90) return { grade: 'O', gradePoint: 10, status: 'Outstanding' };
  if (totalMarks >= 80) return { grade: 'A+', gradePoint: 9, status: 'Excellent' };
  if (totalMarks >= 70) return { grade: 'A', gradePoint: 8, status: 'Very Good' };
  if (totalMarks >= 60) return { grade: 'B+', gradePoint: 7, status: 'Good' };
  if (totalMarks >= 50) return { grade: 'B', gradePoint: 6, status: 'Above Average' };
  if (totalMarks >= 40) return { grade: 'C', gradePoint: 5, status: 'Pass' };
  return { grade: 'F', gradePoint: 0, status: 'Fail' };
};
