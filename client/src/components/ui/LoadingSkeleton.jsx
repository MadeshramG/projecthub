export function CardSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card-surface animate-pulse p-5">
          <div className="mb-4 h-36 w-full bg-zinc-900" />
          <div className="mb-2 h-5 w-3/4 bg-zinc-800" />
          <div className="mb-4 h-4 w-full bg-zinc-900" />
          <div className="flex gap-2">
            <div className="h-6 w-16 bg-zinc-800" />
            <div className="h-6 w-20 bg-zinc-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageLoader({ label = 'Loading ProjectHub...' }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-zinc-400">
      <div className="h-8 w-8 animate-spin border-4 border-zinc-800 border-t-blue-500" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
