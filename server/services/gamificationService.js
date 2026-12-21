const StudentProfile = require('../models/StudentProfile');
const Submission = require('../models/Submission');
const Milestone = require('../models/Milestone');
const Review = require('../models/Review');
const Team = require('../models/Team');

/**
 * Recomputes a student's contribution points and unlocked badges idempotently
 * from verified MongoDB records. Failures are logged without breaking callers.
 */
const syncStudentGamification = async (userId) => {
  if (!userId) return null;
  try {
    const profile = await StudentProfile.findOne({ user: userId });
    if (!profile) return null;

    const [approvedSubmissionsCount, approvedMilestonesCount, fiveStarReviewsCount, teamsCount] =
      await Promise.all([
        Submission.countDocuments({
          $or: [{ submittedBy: userId }, { teamMembers: userId }],
          status: 'APPROVED',
        }),
        Milestone.countDocuments({ submittedBy: userId, status: 'APPROVED' }),
        Review.countDocuments({ reviewedUser: userId, rating: 5, isHidden: false }),
        Team.countDocuments({ 'members.user': userId }),
      ]);

    let points = 0;
    points += approvedSubmissionsCount * 100;
    points += approvedMilestonesCount * 25;
    points += fiveStarReviewsCount * 30;
    points += teamsCount * 20;
    if (profile.completionPercentage >= 80) {
      points += 15;
    }

    const existingBadgeCodes = new Map(
      (profile.badges || []).map((b) => [b.code, b.earnedAt || new Date()])
    );
    const unlocked = [];
    const addBadge = (code, label) => {
      unlocked.push({
        code,
        label,
        earnedAt: existingBadgeCodes.get(code) || new Date(),
      });
    };

    if (approvedSubmissionsCount >= 1) addBadge('FIRST_SHIP', 'First Ship');
    if (approvedMilestonesCount >= 2) addBadge('MILESTONE_PRO', 'Milestone Pro');
    if (teamsCount >= 1) addBadge('TEAM_BUILDER', 'Team Builder');
    if (profile.averageRating >= 4.5 && profile.totalReviews >= 1) {
      addBadge('TOP_RATED', 'Top Rated');
    }
    if (profile.completionPercentage >= 80) {
      addBadge('VERIFIED_BUILDER', 'Complete Builder Profile');
    }

    profile.points = points;
    profile.badges = unlocked;
    await profile.save();
    return profile;
  } catch (err) {
    console.error('[Gamification Sync Warning]', err.message);
    return null;
  }
};

module.exports = { syncStudentGamification };
