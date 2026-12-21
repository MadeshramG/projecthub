const { z } = require('zod');
const { ORGANIZATION_TYPES } = require('../models/OrganizationProfile');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

const registerStudentSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm password is required'),
    collegeName: z.string().trim().min(2, 'College name is required').max(150),
    department: z.string().trim().min(2, 'Department is required').max(120),
    academicYear: z.string().trim().min(1, 'Academic year is required').max(50),
    phoneNumber: z.string().trim().max(25).optional().or(z.literal('')),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const registerOrganizationSchema = z
  .object({
    organizationName: z.string().trim().min(2, 'Organization name is required').max(150),
    officialEmail: z.string().trim().email('Valid official email is required').toLowerCase(),
    password: passwordSchema,
    confirmPassword: z.string().optional(),
    organizationType: z.enum(ORGANIZATION_TYPES, {
      errorMap: () => ({ message: 'Please select a valid organization type' }),
    }),
    website: z.string().trim().max(250).optional().or(z.literal('')),
    contactPerson: z.string().trim().min(2, 'Contact person is required').max(100),
    contactNumber: z.string().trim().min(5, 'Contact number is required').max(25),
  })
  .refine((data) => !data.confirmPassword || data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

const resetPasswordSchema = z
  .object({
    token: z.string().min(10, 'Reset token is required'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

module.exports = {
  registerStudentSchema,
  registerOrganizationSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
};
