export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;

  return (
    <div className="mt-8 flex items-center justify-between border-t border-zinc-800 pt-5">
      <p className="text-sm text-zinc-400">
        Page <span className="font-semibold text-white">{meta.page}</span> of{' '}
        <span className="font-semibold text-white">{meta.totalPages}</span> ({meta.total} total)
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!meta.hasPrevPage}
          onClick={() => onPageChange(meta.page - 1)}
          className="btn-secondary px-3 py-2"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={!meta.hasNextPage}
          onClick={() => onPageChange(meta.page + 1)}
          className="btn-secondary px-3 py-2"
        >
          Next
        </button>
      </div>
    </div>
  );
}
