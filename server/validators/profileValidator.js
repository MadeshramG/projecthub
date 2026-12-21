const { z } = require('zod');
const { ORGANIZATION_TYPES } = require('../models/OrganizationProfile');

const stringArray = z.array(z.string().trim().min(1).max(60)).max(40).optional();
const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((val) => !val || /^https?:\/\/.+/i.test(val), 'Must be a valid http/https URL')
  .optional()
  .or(z.literal(''));

const updateStudentProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  collegeName: z.string().trim().min(2).max(150).optional(),
  department: z.string().trim().min(2).max(120).optional(),
  academicYear: z.string().trim().min(1).max(50).optional(),
  phoneNumber: z.string().trim().max(25).optional(),
  bio: z.string().trim().max(1200).optional(),
  technicalSkills: stringArray,
  programmingLanguages: stringArray,
  frameworks: stringArray,
  toolsAndTechnologies: stringArray,
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  portfolioUrl: optionalUrl,
  areasOfInterest: stringArray,
  previousExperience: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        organization: z.string().trim().max(120).optional().default(''),
        duration: z.string().trim().max(60).optional().default(''),
        description: z.string().trim().max(1000).optional().default(''),
      })
    )
    .max(15)
    .optional(),
  achievements: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(150),
        issuer: z.string().trim().max(120).optional().default(''),
        year: z.string().trim().max(20).optional().default(''),
        description: z.string().trim().max(500).optional().default(''),
      })
    )
    .max(20)
    .optional(),
  certificates: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(150),
        issuer: z.string().trim().max(120).optional().default(''),
        issuedDate: z.string().trim().max(40).optional().default(''),
        credentialUrl: optionalUrl.default(''),
      })
    )
    .max(20)
    .optional(),
  profileVisibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
});

const updateOrganizationProfileSchema = z.object({
  organizationName: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(2000).optional(),
  industry: z.string().trim().max(100).optional(),
  organizationType: z.enum(ORGANIZATION_TYPES).optional(),
  website: optionalUrl,
  location: z.string().trim().max(150).optional(),
  contactPerson: z.string().trim().min(2).max(100).optional(),
  contactNumber: z.string().trim().min(5).max(25).optional(),
  socialLinks: z
    .object({
      linkedin: optionalUrl.default(''),
      github: optionalUrl.default(''),
      twitter: optionalUrl.default(''),
      other: optionalUrl.default(''),
    })
    .optional(),
});

const verificationRequestSchema = z.object({
  registrationNumber: z.string().trim().max(100).optional().default(''),
  supportingNotes: z.string().trim().max(1500).optional().default(''),
});

module.exports = {
  updateStudentProfileSchema,
  updateOrganizationProfileSchema,
  verificationRequestSchema,
};
