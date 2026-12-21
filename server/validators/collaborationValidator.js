const { z } = require('zod');
const { TEAM_ROLES } = require('../models/Team');

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((val) => !val || /^https?:\/\/.+/i.test(val), 'Must be a valid http/https URL')
  .optional()
  .or(z.literal(''));

const createApplicationSchema = z.object({
  projectId: z.string().min(1, 'Project ID is required'),
  applicationType: z.enum(['INDIVIDUAL', 'TEAM']).default('INDIVIDUAL'),
  teamId: z.string().optional().nullable(),
  coverLetter: z
    .string()
    .trim()
    .min(20, 'Cover letter must be at least 20 characters')
    .max(2500),
  relevantSkills: z.array(z.string().trim().min(1).max(60)).max(25).optional().default([]),
  githubProfile: optionalUrl,
  portfolioUrl: optionalUrl,
  screeningAnswers: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(300),
        answer: z.string().trim().max(1500),
      })
    )
    .max(5)
    .optional()
    .default([]),
});

const scheduleInterviewSchema = z.object({
  scheduledAt: z.coerce.date(),
  meetingUrl: z
    .string()
    .trim()
    .min(1, 'Meeting link is required')
    .refine((val) => /^https?:\/\/.+/i.test(val), 'Must be a valid http/https URL'),
  notes: z.string().trim().max(1000).optional().default(''),
});

const reviewApplicationSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'ACCEPTED', 'REJECTED']),
  selectionNotes: z.string().trim().max(1000).optional().default(''),
});

const createTeamSchema = z.object({
  name: z.string().trim().min(2, 'Team name must be at least 2 characters').max(100),
  description: z.string().trim().max(1000).optional().default(''),
  projectId: z.string().optional().nullable(),
  maxSize: z.coerce.number().int().min(1).max(20).optional().default(5),
  isOpenForRequests: z.boolean().optional().default(true),
});

const updateTeamSchema = createTeamSchema.partial();

const assignRoleSchema = z.object({
  role: z.enum(TEAM_ROLES),
});

const createInvitationSchema = z.object({
  teamId: z.string().min(1, 'Team ID is required'),
  recipientId: z.string().optional(),
  type: z.enum(['INVITATION', 'JOIN_REQUEST']),
  proposedRole: z.enum(TEAM_ROLES).optional().default('Other'),
  message: z.string().trim().max(500).optional().default(''),
});

const respondInvitationSchema = z.object({
  decision: z.enum(['ACCEPTED', 'REJECTED']),
});

module.exports = {
  createApplicationSchema,
  reviewApplicationSchema,
  scheduleInterviewSchema,
  createTeamSchema,
  updateTeamSchema,
  assignRoleSchema,
  createInvitationSchema,
  respondInvitationSchema,
};
