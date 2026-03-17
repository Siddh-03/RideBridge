import React, { useState, useEffect } from "react";
import { Loader2, Search, Trash2, Shield, ShieldCheck, ChevronLeft, ChevronRight } from "lucide-react";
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
      toast({ title: "User Deleted", description: `${userName} has been removed.` });
      fetchUsers();
    } catch (error) {
      toast({ title: "Delete Failed", description: error.response?.data?.message || "Error", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="glass-card p-4">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or mobile..."
              className="input-field pl-10 w-full"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            className="input-field w-auto cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="driver">Drivers</option>
            <option value="rider">Riders</option>
          </select>
          <Button type="submit" className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold">
            Search
          </Button>
        </form>
      </div>

      {/* Results count */}
      <p className="text-xs text-slate-500">{total} user{total !== 1 ? "s" : ""} found</p>

      {/* Table */}
      <div className="glass-card overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">No users found</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Name</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Email</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Mobile</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Type</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Aadhaar</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">License</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Rating</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Joined</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-slate-400">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3 text-white font-medium">{user.name}</td>
                  <td className="px-4 py-3 text-slate-300">{user.email}</td>
                  <td className="px-4 py-3 text-slate-300">{user.mobile}</td>
                  <td className="px-4 py-3">
                    <span className={`badge text-xs capitalize ${
                      user.userType === "driver" ? "badge-teal" : "badge-cyan"
                    }`}>
                      {user.userType}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {user.aadhar ? (
                      <div className="flex items-center gap-1">
                        {user.aadharVerified ? (
                          <ShieldCheck className="w-3.5 h-3.5 text-green-400" />
                        ) : (
                          <Shield className="w-3.5 h-3.5 text-red-400" />
                        )}
                        <span className={`text-xs ${user.aadharVerified ? "text-green-400" : "text-red-400"}`}>
                          {user.aadharVerified ? "Verified" : "Invalid"}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {user.license ? (
                      <div className="flex items-center gap-1">
                        {user.licenseVerified ? (
                          <ShieldCheck className="w-3.5 h-3.5 text-green-400" />
                        ) : (
                          <Shield className="w-3.5 h-3.5 text-red-400" />
                        )}
                        <span className={`text-xs ${user.licenseVerified ? "text-green-400" : "text-red-400"}`}>
                          {user.licenseVerified ? "Verified" : "Invalid"}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-amber-400 font-medium">{user.rating?.toFixed(1) || "—"}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs">
                    {new Date(user.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-slate-400 hover:text-red-400 hover:bg-red-400/10 h-7 w-7 p-0"
                      onClick={() => handleDelete(user._id, user.name)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            size="sm"
            variant="ghost"
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
            className="text-slate-400 hover:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-slate-400">
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="ghost"
            disabled={page === totalPages}
            onClick={() => setPage(p => p + 1)}
            className="text-slate-400 hover:text-white"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
