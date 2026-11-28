
interface CourseRules {
  minAttendance: number;
  maxAttendance: number;
  minTheoryMarks: number;
  maxTheoryMarks: number;
  minPracticalMarks: number;
  maxPracticalMarks: number;
}

interface Candidate {
  name: string;
  attendance: number;
  theoryMarks: number;
  practicalMarks: number;
}

export function checkEligibility(
  candidate: Candidate,
  rules: CourseRules
) {
  const reasons: string[] = [];

  if (
    candidate.attendance < rules.minAttendance ||
    candidate.attendance > rules.maxAttendance
  ) {
    reasons.push("Attendance outside allowed range");
  }

  if (
    candidate.theoryMarks < rules.minTheoryMarks ||
    candidate.theoryMarks > rules.maxTheoryMarks
  ) {
    reasons.push("Theory marks outside allowed range");
  }

  if (
    candidate.practicalMarks < rules.minPracticalMarks ||
    candidate.practicalMarks > rules.maxPracticalMarks
  ) {
    reasons.push("Practical marks outside allowed range");
  }

  return {
    candidateName: candidate.name,
    eligible: reasons.length === 0,
    status: reasons.length === 0
      ? "ELIGIBLE"
      : "NOT_ELIGIBLE",
    reasons
  };
}
