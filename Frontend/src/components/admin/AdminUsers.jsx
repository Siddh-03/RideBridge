import React, { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api";

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/users", {
        params: { page, search, type: typeFilter, limit: 15 },
      });
      setUsers(res.data.users);
      setTotalPages(res.data.pages);
      setTotal(res.data.total);
    } catch (error) {
      console.error("Fetch users error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, typeFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  const handleDelete = async (userId, userName) => {
    if (!window.confirm(`Delete user "${userName}" and all their rides? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      toast({ title: "User deleted", description: `${userName} has been removed.` });
      fetchUsers();
    } catch (error) {
      toast({ title: "Could not delete", description: error.response?.data?.message || "Error", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and filters */}
      <form onSubmit={handleSearch} className="flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1 sm:max-w-sm">
          <label htmlFor="admin-user-search" className="field-label">
            Search users
          </label>
          <input
            id="admin-user-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email or mobile"
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="admin-user-type" className="field-label">
            Type
          </label>
          <select
            id="admin-user-type"
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            className="input-field !w-auto"
          >
            <option value="all">All types</option>
            <option value="driver">Drivers</option>
            <option value="rider">Riders</option>
          </select>
        </div>
        <Button type="submit" variant="brand" className="px-5">
          Search
        </Button>
      </form>

      <p className="tnum text-sm text-soft">{total} user{total !== 1 ? "s" : ""} found</p>

      {/* Table */}
      <div className="relative overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : users.length === 0 ? (
          <p className="border-t border-ink py-6 text-[15px] text-soft">No users found</p>
        ) : (
          <table className="w-full min-w-[56rem] border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-ink text-[13px] text-soft">
                <th className="py-2 pr-4 font-semibold">Name</th>
                <th className="py-2 pr-4 font-semibold">Email</th>
                <th className="py-2 pr-4 font-semibold">Mobile</th>
                <th className="py-2 pr-4 font-semibold">Type</th>
                <th className="py-2 pr-4 font-semibold">Aadhaar</th>
                <th className="py-2 pr-4 font-semibold">Licence</th>
                <th className="py-2 pr-4 text-right font-semibold">Rating</th>
                <th className="py-2 pr-4 font-semibold">Joined</th>
                <th className="py-2 text-right font-semibold">
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id} className="border-b border-line hover:bg-surface">
                  <td className="py-2.5 pr-4 font-semibold text-ink">{user.name}</td>
                  <td className="py-2.5 pr-4 text-soft">{user.email}</td>
                  <td className="tnum py-2.5 pr-4 text-soft">{user.mobile}</td>
                  <td className="py-2.5 pr-4 capitalize text-ink">{user.userType}</td>
                  <td className="py-2.5 pr-4">
                    {user.aadhar ? (
                      <span className={user.aadharVerified ? "font-medium text-brand" : "font-medium text-danger"}>
                        {user.aadharVerified ? "Verified" : "Invalid"}
                      </span>
                    ) : (
                      <span className="text-faint">Not given</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4">
                    {user.license ? (
                      <span className={user.licenseVerified ? "font-medium text-brand" : "font-medium text-danger"}>
                        {user.licenseVerified ? "Verified" : "Invalid"}
                      </span>
                    ) : (
                      <span className="text-faint">Not given</span>
                    )}
                  </td>
                  <td className="tnum py-2.5 pr-4 text-right text-ink">{user.rating?.toFixed(1) || "–"}</td>
                  <td className="tnum py-2.5 pr-4 text-soft">
                    {new Date(user.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      className="text-sm font-semibold text-danger underline decoration-danger/40 underline-offset-[3px] hover:decoration-danger"
                      onClick={() => handleDelete(user._id, user.name)}
                      aria-label={`Delete ${user.name}`}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center gap-3">
          <Button size="sm" variant="quiet" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
            Previous
          </Button>
          <span className="tnum text-sm text-soft">
            Page {page} of {totalPages}
          </span>
          <Button size="sm" variant="quiet" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
