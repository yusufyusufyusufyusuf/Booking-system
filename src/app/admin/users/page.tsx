"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher";

interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
  _count: { bookings: number };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);

  async function load() {
    setUsers(await api<User[]>("/api/admin/users"));
  }
  useEffect(() => {
    load();
  }, []);

  async function setRole(userId: string, role: "USER" | "ADMIN") {
    await api("/api/admin/users", { method: "PATCH", json: { userId, role } });
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Members</h1>
      <div className="mt-6 overflow-x-auto card">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Bookings</th>
              <th className="p-3">Joined</th>
              <th className="p-3">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="p-3 font-medium text-slate-800">{u.name}</td>
                <td className="p-3 text-slate-600">{u.email}</td>
                <td className="p-3 text-slate-600">{u.phone || "—"}</td>
                <td className="p-3 text-slate-600">{u._count.bookings}</td>
                <td className="p-3 text-slate-600">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                <td className="p-3">
                  <select
                    className="input w-28 py-1"
                    value={u.role}
                    onChange={(e) => setRole(u.id, e.target.value as "USER" | "ADMIN")}
                  >
                    <option value="USER">User</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
