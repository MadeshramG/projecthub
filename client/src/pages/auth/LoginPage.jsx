import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { ROLE_DASHBOARD_HOME } from '../../utils/constants';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const data = await login(values);
      toast.success(`Welcome back, ${data.user.name}!`);
      const redirectTo =
        location.state?.from?.pathname || ROLE_DASHBOARD_HOME[data.user.role] || '/';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center px-4 py-12">
      <div className="card-surface w-full max-w-md p-8">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center border border-blue-500 bg-blue-600 text-sm font-black text-white">
            PH
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-white">Sign in to ProjectHub</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Access your dashboard, workspaces, and teams.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-400">
              Email Address
            </label>
            <input
              type="email"
              {...register('email')}
              placeholder="you@university.edu"
              className="input-field"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase text-zinc-400">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-emerald-400 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              {...register('password')}
              placeholder="••••••••"
              className="input-field"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          New to ProjectHub?{' '}
          <Link to="/register" className="font-semibold text-blue-400 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
