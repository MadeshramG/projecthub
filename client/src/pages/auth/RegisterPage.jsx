import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { ORGANIZATION_TYPES, ROLE_DASHBOARD_HOME } from '../../utils/constants';

const passwordRule = z
  .string()
  .min(8, 'Minimum 8 characters')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[0-9]/, 'Include a number');

const studentSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    email: z.string().email('Valid email is required'),
    password: passwordRule,
    confirmPassword: z.string().min(1, 'Confirm your password'),
    collegeName: z.string().min(2, 'College name is required'),
    department: z.string().min(2, 'Department is required'),
    academicYear: z.string().min(1, 'Academic year is required'),
    phoneNumber: z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const orgSchema = z
  .object({
    organizationName: z.string().min(2, 'Organization name is required'),
    officialEmail: z.string().email('Valid official email is required'),
    password: passwordRule,
    confirmPassword: z.string().min(1, 'Confirm your password'),
    organizationType: z.enum(ORGANIZATION_TYPES),
    website: z.string().optional(),
    contactPerson: z.string().min(2, 'Contact person is required'),
    contactNumber: z.string().min(5, 'Contact number is required'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialTab =
    searchParams.get('role') === 'organization' ? 'ORGANIZATION' : 'STUDENT';
  const [roleTab, setRoleTab] = useState(initialTab);
  const [submitting, setSubmitting] = useState(false);

  const { registerStudent, registerOrganization } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const studentForm = useForm({ resolver: zodResolver(studentSchema) });
  const orgForm = useForm({
    resolver: zodResolver(orgSchema),
    defaultValues: { organizationType: 'Startup' },
  });

  const handleStudentSubmit = async (values) => {
    setSubmitting(true);
    try {
      const data = await registerStudent(values);
      toast.success('Student account created! Welcome to ProjectHub.');
      navigate(ROLE_DASHBOARD_HOME[data.user.role], { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrgSubmit = async (values) => {
    setSubmitting(true);
    try {
      const data = await registerOrganization(values);
      toast.success('Organization account created! Welcome to ProjectHub.');
      navigate(ROLE_DASHBOARD_HOME[data.user.role], { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="card-surface p-6 sm:p-8">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Join ProjectHub</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Choose your account type to start collaborating.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 border border-zinc-700 bg-black p-1">
          <button
            type="button"
            onClick={() => setRoleTab('STUDENT')}
            className={`py-2.5 text-sm font-bold transition-all ${
              roleTab === 'STUDENT'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-emerald-400'
            }`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => setRoleTab('ORGANIZATION')}
            className={`py-2.5 text-sm font-bold transition-all ${
              roleTab === 'ORGANIZATION'
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-emerald-400'
            }`}
          >
            Organization
          </button>
        </div>

        {roleTab === 'STUDENT' ? (
          <form
            onSubmit={studentForm.handleSubmit(handleStudentSubmit)}
            className="mt-6 space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Full Name *
                </label>
                <input
                  {...studentForm.register('fullName')}
                  placeholder="Aarav Sharma"
                  className="input-field"
                />
                {studentForm.formState.errors.fullName && (
                  <p className="mt-1 text-xs text-rose-400">
                    {studentForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Email *
                </label>
                <input
                  type="email"
                  {...studentForm.register('email')}
                  placeholder="student@college.edu"
                  className="input-field"
                />
                {studentForm.formState.errors.email && (
                  <p className="mt-1 text-xs text-rose-400">
                    {studentForm.formState.errors.email.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  College Name *
                </label>
                <input
                  {...studentForm.register('collegeName')}
                  placeholder="State Institute of Technology"
                  className="input-field"
                />
                {studentForm.formState.errors.collegeName && (
                  <p className="mt-1 text-xs text-rose-400">
                    {studentForm.formState.errors.collegeName.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Department *
                </label>
                <input
                  {...studentForm.register('department')}
                  placeholder="Computer Science"
                  className="input-field"
                />
                {studentForm.formState.errors.department && (
                  <p className="mt-1 text-xs text-rose-400">
                    {studentForm.formState.errors.department.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Academic Year *
                </label>
                <select {...studentForm.register('academicYear')} className="input-field">
                  <option value="">Select Year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
                {studentForm.formState.errors.academicYear && (
                  <p className="mt-1 text-xs text-rose-400">
                    {studentForm.formState.errors.academicYear.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Phone Number (Optional)
                </label>
                <input
                  {...studentForm.register('phoneNumber')}
                  placeholder="+1 555 010 2030"
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Password *
                </label>
                <input
                  type="password"
                  {...studentForm.register('password')}
                  placeholder="Min 8 chars, A-Z, a-z, 0-9"
                  className="input-field"
                />
                {studentForm.formState.errors.password && (
                  <p className="mt-1 text-xs text-rose-400">
                    {studentForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  {...studentForm.register('confirmPassword')}
                  placeholder="Repeat password"
                  className="input-field"
                />
                {studentForm.formState.errors.confirmPassword && (
                  <p className="mt-1 text-xs text-rose-400">
                    {studentForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Creating Account...' : 'Create Student Account'}
            </button>
          </form>
        ) : (
          <form onSubmit={orgForm.handleSubmit(handleOrgSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Organization Name *
                </label>
                <input
                  {...orgForm.register('organizationName')}
                  placeholder="NovaTech Labs"
                  className="input-field"
                />
                {orgForm.formState.errors.organizationName && (
                  <p className="mt-1 text-xs text-rose-400">
                    {orgForm.formState.errors.organizationName.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Official Email *
                </label>
                <input
                  type="email"
                  {...orgForm.register('officialEmail')}
                  placeholder="projects@company.com"
                  className="input-field"
                />
                {orgForm.formState.errors.officialEmail && (
                  <p className="mt-1 text-xs text-rose-400">
                    {orgForm.formState.errors.officialEmail.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Organization Type *
                </label>
                <select {...orgForm.register('organizationType')} className="input-field">
                  {ORGANIZATION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Website URL
                </label>
                <input
                  type="url"
                  {...orgForm.register('website')}
                  placeholder="https://company.com"
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Contact Person *
                </label>
                <input
                  {...orgForm.register('contactPerson')}
                  placeholder="Elena Vance"
                  className="input-field"
                />
                {orgForm.formState.errors.contactPerson && (
                  <p className="mt-1 text-xs text-rose-400">
                    {orgForm.formState.errors.contactPerson.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Contact Number *
                </label>
                <input
                  {...orgForm.register('contactNumber')}
                  placeholder="+1 415 555 0192"
                  className="input-field"
                />
                {orgForm.formState.errors.contactNumber && (
                  <p className="mt-1 text-xs text-rose-400">
                    {orgForm.formState.errors.contactNumber.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Password *
                </label>
                <input
                  type="password"
                  {...orgForm.register('password')}
                  placeholder="Min 8 chars, A-Z, a-z, 0-9"
                  className="input-field"
                />
                {orgForm.formState.errors.password && (
                  <p className="mt-1 text-xs text-rose-400">
                    {orgForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-zinc-400">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  {...orgForm.register('confirmPassword')}
                  placeholder="Repeat password"
                  className="input-field"
                />
                {orgForm.formState.errors.confirmPassword && (
                  <p className="mt-1 text-xs text-rose-400">
                    {orgForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Registering...' : 'Register Organization'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-zinc-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
