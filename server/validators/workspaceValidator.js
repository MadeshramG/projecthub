const { z } = require('zod');

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((val) => !val || /^https?:\/\/.+/i.test(val), 'Must be a valid http/https URL')
  .optional()
  .or(z.literal(''));

const updateWorkspaceSchema = z.object({
  status: z.enum(['Not Started', 'In Progress', 'Under Review', 'Completed', 'Cancelled']).optional(),
  githubRepoUrl: optionalUrl,
});

const addWorkspaceUpdateSchema = z.object({
  content: z.string().trim().min(3, 'Update content is required').max(2000),
});

const createMilestoneSchema = z.object({
  workspaceId: z.string().min(1),
  title: z.string().trim().min(3, 'Milestone title is required').max(150),
  description: z.string().trim().max(1500).optional().default(''),
  startDate: z.coerce.date().optional(),
  dueDate: z.coerce.date(),
  assignedMembers: z.array(z.string()).optional().default([]),
});

const updateMilestoneSchema = createMilestoneSchema.omit({ workspaceId: true }).partial();

const reviewMilestoneSchema = z.object({
  decision: z.enum(['APPROVED', 'REVISION_REQUESTED']),
  reviewFeedback: z.string().trim().max(1500).optional().default(''),
});

const createTaskSchema = z.object({
  workspaceId: z.string().min(1),
  milestoneId: z.string().optional().nullable(),
  title: z.string().trim().min(2, 'Task title is required').max(150),
  description: z.string().trim().max(1500).optional().default(''),
  assignedTo: z.string().optional().nullable(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional().default('Medium'),
  deadline: z.coerce.date().optional().nullable(),
  status: z.enum(['To Do', 'In Progress', 'Completed']).optional().default('To Do'),
});

const updateTaskSchema = createTaskSchema.omit({ workspaceId: true }).partial();

const createSubmissionSchema = z.object({
  projectId: z.string().min(1),
  summary: z.string().trim().min(20, 'Summary must be at least 20 characters').max(3000),
  githubRepoUrl: z
    .string()
    .trim()
    .min(1, 'GitHub repository URL is required')
    .refine((val) => /^https?:\/\/.+/i.test(val), 'Must be a valid http/https URL'),
  liveUrl: optionalUrl,
  documentationUrl: optionalUrl,
  completionNotes: z.string().trim().max(2000).optional().default(''),
});

const reviewSubmissionSchema = z.object({
  decision: z.enum(['APPROVED', 'MODIFICATION_REQUESTED']),
  ownerFeedback: z.string().trim().max(2000).optional().default(''),
});

module.exports = {
  updateWorkspaceSchema,
  addWorkspaceUpdateSchema,
  createMilestoneSchema,
  updateMilestoneSchema,
  reviewMilestoneSchema,
  createTaskSchema,
  updateTaskSchema,
  createSubmissionSchema,
  reviewSubmissionSchema,
};
