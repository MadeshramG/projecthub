import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate } from '../../utils/formatters';
import { downloadCsv } from '../../utils/csvExport';
import StatusBadge from '../../components/ui/StatusBadge';
import Pagination from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/LoadingSkeleton';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const debouncedSearch = useDebounce(search, 300);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.listUsers({
        page,
        limit: 20,
        search: debouncedSearch || undefined,
        role: role || undefined,
        status: status || undefined,
      });
      setUsers(res.data?.users || []);
      setMeta(res.meta || null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [debouncedSearch, role, status, page]);

  const handleSuspend = async (u) => {
    const reason = window.prompt(`Enter suspension reason for ${u.name}:`, 'Policy violation');
    if (reason === null) return;
    try {
      await adminService.suspendUser(u._id, reason);
      toast.success('User suspended.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleReactivate = async (u) => {
    try {
      await adminService.reactivateUser(u._id);
      toast.success('User reactivated.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">User Management</h1>
          <p className="text-sm text-zinc-400">
            Search users, filter by role, suspend inappropriate accounts, or reactivate users.
          </p>
        </div>
        {users.length > 0 && (
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'projecthub-users',
                ['Name', 'Email', 'Role', 'Status', 'Joined'],
                users.map((u) => [u.name, u.email, u.role, u.status, formatDate(u.createdAt)])
              )
            }
            className="btn-secondary py-2 text-xs"
          >
            Export Users CSV
          </button>
        )}
      </div>

      <div className="card-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or email..."
            className="input-field"
          />
        </div>
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="input-field"
        >
          <option value="">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="ORGANIZATION">Organizations</option>
          <option value="ADMIN">Admins</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="input-field"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {loading ? (
        <PageLoader label="Loading users..." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-black text-xs font-bold uppercase text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-zinc-900/60">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-white">{u.name}</p>
                    <p className="text-xs text-zinc-400">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-bold text-blue-400">{u.role}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-400">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {u.role !== 'ADMIN' &&
                      (u.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => handleSuspend(u)}
                          className="btn-danger py-1.5 text-xs"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleReactivate(u)}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          Reactivate
                        </button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
    </div>
  );
}
