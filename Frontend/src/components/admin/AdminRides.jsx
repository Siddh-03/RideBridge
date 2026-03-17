import React, { useState, useEffect } from "react";
import { Loader2, Search, Trash2, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import api from "@/lib/api";

const AdminRides = () => {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchRides = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/rides", {
        params: { page, search, limit: 15 },
      });
      setRides(res.data.rides);
      setTotalPages(res.data.pages);
      setTotal(res.data.total);
    } catch (error) {
      console.error("Fetch rides error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRides();
  }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRides();
  };

  const handleDelete = async (rideId) => {
    if (!window.confirm("Delete this ride? This cannot be undone.")) return;
    try {
      await api.delete(`/admin/rides/${rideId}`);
      toast({ title: "Ride Deleted" });
      fetchRides();
    } catch (error) {
      toast({ title: "Delete Failed", description: error.response?.data?.message || "Error", variant: "destructive" });
    }
  };

  const getStatusBadge = (ride) => {
    const now = new Date();
    const rideDate = new Date(ride.date);
    if (ride.status === "cancelled") return <span className="badge text-xs bg-red-400/10 text-red-400 border border-red-400/20">Cancelled</span>;
    if (rideDate < now) return <span className="badge text-xs bg-slate-400/10 text-slate-400 border border-slate-400/20">Completed</span>;
    return <span className="badge text-xs bg-green-400/10 text-green-400 border border-green-400/20">Active</span>;
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="glass-card p-4">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by from/to location..."
              className="input-field pl-10 w-full"
            />
          </div>
          <Button type="submit" className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold">
            Search
          </Button>
        </form>
      </div>

      <p className="text-xs text-slate-500">{total} ride{total !== 1 ? "s" : ""} found</p>

      {/* Table */}
      <div className="glass-card overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
          </div>
        ) : rides.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">No rides found</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Route</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Driver</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Date</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Time</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Price</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Seats</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Bookings</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Status</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-slate-400">Action</th>
              </tr>
            </thead>
            <tbody>
              {rides.map((ride) => (
                <tr key={ride._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-white text-xs font-medium truncate max-w-[150px]">{ride.from}</p>
                        <p className="text-slate-500 text-[10px]">→ {ride.to}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-300 text-xs">{ride.driver?.name || "—"}</td>
                  <td className="px-4 py-3 text-slate-300 text-xs">
                    {new Date(ride.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </td>
                  <td className="px-4 py-3 text-slate-300 text-xs">{ride.time}</td>
                  <td className="px-4 py-3 text-white font-medium">₹{ride.price}</td>
                  <td className="px-4 py-3 text-slate-300 text-xs">{ride.availableSeats}</td>
                  <td className="px-4 py-3 text-slate-300 text-xs">
                    {ride.bookings?.length || 0}
                    {ride.bookings?.filter(b => b.status === "confirmed").length > 0 && (
                      <span className="text-green-400 ml-1">
                        ({ride.bookings.filter(b => b.status === "confirmed").length} ✓)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{getStatusBadge(ride)}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-slate-400 hover:text-red-400 hover:bg-red-400/10 h-7 w-7 p-0"
                      onClick={() => handleDelete(ride._id)}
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
          <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="text-slate-400 hover:text-white">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-slate-400">Page {page} of {totalPages}</span>
          <Button size="sm" variant="ghost" disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="text-slate-400 hover:text-white">
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminRides;
