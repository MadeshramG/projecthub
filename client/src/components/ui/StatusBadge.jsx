const STATUS_MAP = {
  OPEN: 'bg-emerald-950 text-emerald-400 border-emerald-600',
  ACTIVE: 'bg-emerald-950 text-emerald-400 border-emerald-600',
  ACCEPTED: 'bg-emerald-950 text-emerald-400 border-emerald-600',
  APPROVED: 'bg-emerald-950 text-emerald-400 border-emerald-600',
  COMPLETED: 'bg-blue-950 text-blue-400 border-blue-600',
  Completed: 'bg-blue-950 text-blue-400 border-blue-600',
  IN_PROGRESS: 'bg-blue-950 text-blue-300 border-blue-500',
  'In Progress': 'bg-blue-950 text-blue-300 border-blue-500',
  UNDER_REVIEW: 'bg-blue-950 text-blue-200 border-blue-700',
  'Under Review': 'bg-blue-950 text-blue-200 border-blue-700',
  SUBMITTED: 'bg-blue-950 text-blue-300 border-blue-600',
  PENDING: 'bg-amber-950 text-amber-300 border-amber-600',
  PAUSED: 'bg-amber-950 text-amber-300 border-amber-600',
  INVESTIGATING: 'bg-amber-950 text-amber-300 border-amber-600',
  REVISION_REQUESTED: 'bg-orange-950 text-orange-300 border-orange-600',
  MODIFICATION_REQUESTED: 'bg-orange-950 text-orange-300 border-orange-600',
  REJECTED: 'bg-rose-950 text-rose-300 border-rose-600',
  SUSPENDED: 'bg-rose-950 text-rose-300 border-rose-600',
  REMOVED: 'bg-rose-950 text-rose-300 border-rose-600',
  CLOSED: 'bg-zinc-900 text-zinc-400 border-zinc-700',
  WITHDRAWN: 'bg-zinc-900 text-zinc-400 border-zinc-700',
  DRAFT: 'bg-zinc-900 text-zinc-400 border-zinc-700',
  'To Do': 'bg-zinc-900 text-zinc-300 border-zinc-700',
  'Not Started': 'bg-zinc-900 text-zinc-400 border-zinc-700',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_MAP[status] || 'bg-zinc-900 text-zinc-300 border-zinc-700';
  const label = String(status || '').replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {label}
    </span>
  );
}
