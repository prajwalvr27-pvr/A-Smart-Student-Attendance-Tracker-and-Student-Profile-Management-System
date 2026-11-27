import { asyncHandler } from '../middleware/errorMiddleware.js';

// @desc    Intelligent Attendance Calculator & Predictor Studio
// @route   POST /api/calculators/attendance-predict
// @access  Public / Private
export const predictAttendance = asyncHandler(async (req, res) => {
  const { attended = 0, total = 0, target = 75 } = req.body;

  const att = Math.max(0, Number(attended) || 0);
  const tot = Math.max(0, Number(total) || 0);
  const tgt = Math.min(100, Math.max(1, Number(target) || 75));

  // Null-safe current percentage calculation
  const currentPercentage = tot > 0 ? Number(((att / tot) * 100).toFixed(1)) : 0;

  // Recovery formula:
  // (att + x) / (tot + x) >= (tgt / 100)
  // 100*att + 100*x >= tgt*tot + tgt*x
  // (100 - tgt)*x >= tgt*tot - 100*att
  // x >= (tgt*tot - 100*att) / (100 - tgt)
  let consecutiveNeeded = 0;
  if (currentPercentage < tgt) {
    const numerator = (tgt / 100) * tot - att;
    const denominator = 1 - (tgt / 100);
    consecutiveNeeded = denominator > 0 ? Math.max(0, Math.ceil(numerator / denominator)) : 0;
  }

  // Safe bunk margin formula:
  // How many classes 'y' can you miss (att stays same, tot becomes tot + y):
  // att / (tot + y) >= tgt / 100
  // 100*att >= tgt*(tot + y) = tgt*tot + tgt*y
  // tgt*y <= 100*att - tgt*tot
  // y <= (100*att - tgt*tot) / tgt = (att / (tgt/100)) - tot
  let safeBunks = 0;
  if (currentPercentage >= tgt && tgt > 0) {
    const maxTotalClasses = Math.floor(att / (tgt / 100));
    safeBunks = Math.max(0, maxTotalClasses - tot);
  }

  let status = 'ELIGIBLE';
  let badgeColor = '#00FF9D';
  if (currentPercentage < 75) {
    status = 'CRITICAL_SHORTAGE';
    badgeColor = '#FF0055';
  } else if (currentPercentage < 85) {
    status = 'WARNING_BUFFER';
    badgeColor = '#FFB800';
  }

  res.status(200).json({
    success: true,
    data: {
      attended: att,
      total: tot,
      targetPercentage: tgt,
      currentPercentage,
      status,
      badgeColor,
      consecutiveNeeded,
      safeBunks,
      isShortage: currentPercentage < tgt,
      message: currentPercentage < tgt
        ? `You need to attend next ${consecutiveNeeded} consecutive class(es) to reach ${tgt}%.`
        : `You can safely miss up to ${safeBunks} class(es) while staying above ${tgt}%.`
    }
  });
});

// @desc    Automated SGPA & CGPA What-If Simulator
// @route   POST /api/calculators/sgpa-cgpa
// @access  Public / Private
export const calculateSgpaCgpa = asyncHandler(async (req, res) => {
  const { subjects = [], previousSgpas = [] } = req.body;
  // subjects: [ { name, credits, gradePoint or marks } ]

  let totalCredits = 0;
  let totalWeightedPoints = 0;

  const processedSubjects = (subjects || []).map((sub, idx) => {
    const credits = Math.max(1, Number(sub.credits) || 3);
    let gp = Number(sub.gradePoint);

    if (isNaN(gp)) {
      const marks = Number(sub.marks) || 0;
      if (marks >= 90) gp = 10;
      else if (marks >= 80) gp = 9;
      else if (marks >= 70) gp = 8;
      else if (marks >= 60) gp = 7;
      else if (marks >= 50) gp = 6;
      else if (marks >= 40) gp = 5;
      else gp = 0;
    }

    const clampedGp = Math.min(10, Math.max(0, gp));
    totalCredits += credits;
    totalWeightedPoints += credits * clampedGp;

    return {
      name: sub.name || `Subject ${idx + 1}`,
      credits,
      gradePoint: clampedGp,
      weightedPoint: credits * clampedGp
    };
  });

  // Division by zero guard
  const calculatedSgpa = totalCredits > 0
    ? Number((totalWeightedPoints / totalCredits).toFixed(2))
    : 0;

  // CGPA calculation: Average of previous semesters + current SGPA
  const allSgpas = [...previousSgpas.map(s => Number(s) || 0).filter(s => s > 0), calculatedSgpa].filter(s => s > 0);
  const calculatedCgpa = allSgpas.length > 0
    ? Number((allSgpas.reduce((acc, val) => acc + val, 0) / allSgpas.length).toFixed(2))
    : calculatedSgpa;

  // Standard VTU percentage conversion formula: (CGPA - 0.75) * 10
  const equivalentPercentage = calculatedCgpa > 0.75
    ? Number(((calculatedCgpa - 0.75) * 10).toFixed(1))
    : 0;

  res.status(200).json({
    success: true,
    data: {
      totalCredits,
      totalWeightedPoints,
      sgpa: calculatedSgpa,
      cgpa: calculatedCgpa,
      equivalentPercentage,
      subjects: processedSubjects,
      semestersCount: allSgpas.length
    }
  });
});
