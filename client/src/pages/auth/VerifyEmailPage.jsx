import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }

    authService
      .verifyEmail(token)
      .then((res) => {
        setStatus('success');
        setMessage(res.message || 'Your email has been verified!');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(extractErrorMessage(err, 'Verification failed or token expired.'));
      });
  }, [token]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="card-surface w-full max-w-md p-8 text-center">
        <span
          className={`inline-block border px-3 py-1 text-xs font-bold uppercase ${
            status === 'success'
              ? 'border-emerald-500 bg-emerald-950 text-emerald-400'
              : status === 'error'
                ? 'border-rose-500 bg-rose-950 text-rose-400'
                : 'border-blue-500 bg-blue-950 text-blue-300'
          }`}
        >
          {status === 'success' ? 'Verified' : status === 'error' ? 'Error' : 'Verifying'}
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-white">Email Verification</h1>
        <p className="mt-2 text-sm text-zinc-400">{message}</p>
        <Link to="/login" className="btn-primary mt-6">
          Continue to Login
        </Link>
      </div>
    </div>
  );
}
