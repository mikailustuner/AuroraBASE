import { useState } from 'react';

interface UserDraft {
  email: string;
  role: string;
}

export const UsersPage = () => {
  const [users, setUsers] = useState<UserDraft[]>([]);
  const [invite, setInvite] = useState<UserDraft>({ email: '', role: 'viewer' });

  const addUser = () => {
    if (!invite.email) return;
    setUsers([...users, invite]);
    setInvite({ email: '', role: 'viewer' });
  };

  return (
    <div className="space-y-6">
      <section className="glow-card space-y-4">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-white/40">Team</p>
          <h1 className="font-display text-3xl text-white">User Management</h1>
          <p className="text-sm text-white/60">Invite teammates with role-based access.</p>
        </div>
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            className="input-field flex-1"
            placeholder="email@example.com"
            value={invite.email}
            onChange={(e) => setInvite({ ...invite, email: e.target.value })}
          />
          <select
            className="input-field md:max-w-xs"
            value={invite.role}
            onChange={(e) => setInvite({ ...invite, role: e.target.value })}
          >
            <option value="viewer">Viewer</option>
            <option value="operator">Operator</option>
            <option value="admin">Admin</option>
          </select>
          <button className="neon-button" onClick={addUser}>
            Invite
          </button>
        </div>
      </section>
      <div className="glass-panel overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="text-white/60">
            <tr>
              <th className="px-6 py-3">Email</th>
              <th className="px-6 py-3">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {users.map((user) => (
              <tr key={user.email}>
                <td className="px-6 py-3">{user.email}</td>
                <td className="px-6 py-3 capitalize">{user.role}</td>
              </tr>
            ))}
            {!users.length && (
              <tr>
                <td colSpan={2} className="px-6 py-6 text-center text-white/60">
                  No invitations yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};