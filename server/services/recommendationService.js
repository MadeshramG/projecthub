const normalizeSkill = (skill = '') =>
  String(skill)
    .toLowerCase()
    .replace(/\.js$/i, '')
    .replace(/[^a-z0-9+#]/g, '')
    .trim();

const computeSkillMatch = (studentProfile, project) => {
  const rawStudentSkills = [
    ...(studentProfile?.technicalSkills || []),
    ...(studentProfile?.programmingLanguages || []),
    ...(studentProfile?.frameworks || []),
    ...(studentProfile?.toolsAndTechnologies || []),
  ];

  const studentSkillMap = new Map();
  for (const s of rawStudentSkills) {
    const norm = normalizeSkill(s);
    if (norm && !studentSkillMap.has(norm)) {
      studentSkillMap.set(norm, s);
    }
  }

  const required = Array.isArray(project?.requiredSkills) ? project.requiredSkills : [];
  if (required.length === 0) {
    return {
      matchingScore: 0,
      matchingSkills: [],
      missingSkills: [],
      interestMatch: false,
    };
  }

  const matchingSkills = [];
  const missingSkills = [];

  for (const reqSkill of required) {
    const norm = normalizeSkill(reqSkill);
    if (studentSkillMap.has(norm)) {
      matchingSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  let score = Math.round((matchingSkills.length / required.length) * 100);

  // Small interest bonus if category matches student's areas of interest
  const interests = (studentProfile?.areasOfInterest || []).map((i) => i.toLowerCase());
  const categoryLower = (project.category || '').toLowerCase();
  const interestMatch = interests.some(
    (interest) => categoryLower.includes(interest) || interest.includes(categoryLower)
  );
  if (interestMatch && score > 0 && score < 100) {
    score = Math.min(100, score + 5);
  }

  return {
    matchingScore: score,
    matchingSkills,
    missingSkills,
    interestMatch,
  };
};

module.exports = {
  computeSkillMatch,
  normalizeSkill,
};
