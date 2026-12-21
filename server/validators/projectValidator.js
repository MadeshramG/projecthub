const { z } = require('zod');
const {
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
  PROJECT_STATUSES,
} = require('../models/Project');

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((val) => !val || /^https?:\/\/.+/i.test(val), 'Must be a valid http/https URL')
  .optional()
  .or(z.literal(''));

const createProjectSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(150),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(5000),
  objectives: z.union([z.array(z.string().trim().min(1).max(300)), z.string()]).optional(),
  category: z.enum(PROJECT_CATEGORIES),
  projectType: z.enum(PROJECT_TYPES),
  requiredSkills: z
    .array(z.string().trim().min(1).max(60))
    .min(1, 'At least one required skill is needed')
    .max(25),
  experienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  duration: z.string().trim().min(2, 'Duration is required').max(60),
  applicationDeadline: z.coerce.date(),
  requiredTeamSize: z.coerce.number().int().min(1).max(20),
  participationType: z.enum(['Individual', 'Team', 'Both']).default('Both'),
  workMode: z.enum(['Remote', 'On-site', 'Hybrid']).default('Remote'),
  location: z.string().trim().max(120).optional().default('Remote'),
  status: z.enum(['DRAFT', 'OPEN']).optional().default('OPEN'),
  githubRepoUrl: optionalUrl,
  screeningQuestions: z.union([z.array(z.string().trim().min(1).max(300)), z.string()]).optional(),
});

const updateProjectSchema = createProjectSchema.partial();

const updateProjectStatusSchema = z.object({
  status: z.enum(PROJECT_STATUSES),
});

module.exports = {
  createProjectSchema,
  updateProjectSchema,
  updateProjectStatusSchema,
};
