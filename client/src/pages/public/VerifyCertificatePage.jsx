import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { addonsService } from '../../services/addonsService';
import { extractErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';

export default function VerifyCertificatePage() {
  const { code: paramCode } = useParams();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState(paramCode || '');
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(Boolean(paramCode));
  const [error, setError] = useState('');

  const runVerify = async (codeToVerify) => {
    const trimmed = (codeToVerify || '').trim().toUpperCase();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    setCertificate(null);
    try {
      const res = await addonsService.verifyCertificate(trimmed);
      setCertificate(res.data.certificate);
    } catch (err) {
      setError(extractErrorMessage(err, 'Certificate not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramCode) {
      setCodeInput(paramCode);
      runVerify(paramCode);
    }
  }, [paramCode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/verify-certificate/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface p-6 sm:p-8">
        <span className="inline-block border border-emerald-500 bg-emerald-950 px-3 py-1 text-xs font-bold uppercase text-emerald-400">
          Credential Verification
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
          Verify ProjectHub Completion Certificate
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Enter a certificate verification code (for example, <span className="text-blue-400">PH-2026-A1B2C3</span>) to confirm authentic project completion.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Enter Certificate Code (e.g. PH-2026-XXXXXX)"
            className="input-field flex-1 uppercase"
          />
          <button type="submit" disabled={loading} className="btn-primary shrink-0">
            {loading ? 'Verifying...' : 'Verify Certificate'}
          </button>
        </form>

        {error && (
          <div className="mt-6 border border-rose-500 bg-rose-950 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}

        {certificate && (
          <div className="mt-8 border border-emerald-500 bg-black p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
              <span className="border border-emerald-500 bg-emerald-950 px-3 py-1 text-xs font-bold uppercase text-emerald-400">
                Authentic Verified Credential
              </span>
              <span className="font-mono text-xs font-bold text-blue-400">
                {certificate.certificateCode}
              </span>
            </div>

            <div className="mt-6 space-y-3">
              <p className="text-xs uppercase tracking-wider text-zinc-400">Awarded To</p>
              <h2 className="text-2xl font-extrabold text-white">{certificate.studentName}</h2>
              <p className="text-sm text-zinc-300">
                Successfully completed the real-world project{' '}
                <span className="font-bold text-blue-400">{certificate.projectTitle}</span>{' '}
                issued by <span className="font-bold text-emerald-400">{certificate.issuerName}</span>.
              </p>
            </div>

            {certificate.skillsUsed?.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {certificate.skillsUsed.map((sk) => (
                  <span
                    key={sk}
                    className="border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-emerald-400"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4 text-xs text-zinc-400">
              <span>Issued on {formatDate(certificate.issuedAt)}</span>
              {certificate.project?._id && (
                <Link
                  to={`/projects/${certificate.project._id}`}
                  className="font-bold text-blue-400 hover:underline"
                >
                  View Project Record
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
