import React, { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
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
      toast({ title: "Ride deleted" });
      fetchRides();
    } catch (error) {
      toast({ title: "Could not delete", description: error.response?.data?.message || "Error", variant: "destructive" });
    }
  };

  const getStatusBadge = (ride) => {
    const now = new Date();
    const rideDate = new Date(ride.date);
    if (ride.status === "cancelled") return <span className="badge badge-red">Cancelled</span>;
    if (rideDate < now) return <span className="badge">Completed</span>;
    return <span className="badge badge-green">Active</span>;
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <form onSubmit={handleSearch} className="flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1 sm:max-w-sm">
          <label htmlFor="admin-ride-search" className="field-label">
            Search rides
          </label>
          <input
            id="admin-ride-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="From or to location"
            className="input-field"
          />
        </div>
        <Button type="submit" variant="brand" className="px-5">
          Search
        </Button>
      </form>

      <p className="tnum text-sm text-soft">{total} ride{total !== 1 ? "s" : ""} found</p>

      {/* Table */}
      <div className="relative overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : rides.length === 0 ? (
          <p className="border-t border-ink py-6 text-[15px] text-soft">No rides found</p>
        ) : (
          <table className="w-full min-w-[52rem] border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-ink text-[13px] text-soft">
                <th className="py-2 pr-4 font-semibold">Route</th>
                <th className="py-2 pr-4 font-semibold">Driver</th>
                <th className="py-2 pr-4 font-semibold">Date</th>
                <th className="py-2 pr-4 font-semibold">Time</th>
                <th className="py-2 pr-4 text-right font-semibold">Price</th>
                <th className="py-2 pr-4 text-right font-semibold">Seats</th>
                <th className="py-2 pr-4 font-semibold">Bookings</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rides.map((ride) => {
                const confirmed = ride.bookings?.filter((b) => b.status === "confirmed").length || 0;
                return (
                  <tr key={ride._id} className="border-b border-line align-top hover:bg-surface">
                    <td className="max-w-[16rem] py-2.5 pr-4">
                      <p className="truncate font-semibold text-ink">{ride.from}</p>
                      <p className="truncate text-sm text-soft">to {ride.to}</p>
                    </td>
                    <td className="py-2.5 pr-4 text-ink">{ride.driver?.name || "–"}</td>
                    <td className="tnum py-2.5 pr-4 text-soft">
                      {new Date(ride.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </td>
                    <td className="tnum py-2.5 pr-4 text-soft">{ride.time}</td>
                    <td className="tnum py-2.5 pr-4 text-right font-semibold text-ink">₹{ride.price}</td>
                    <td className="tnum py-2.5 pr-4 text-right text-soft">{ride.availableSeats}</td>
                    <td className="tnum py-2.5 pr-4 text-soft">
                      {ride.bookings?.length || 0}
                      {confirmed > 0 && <span className="text-brand"> ({confirmed} confirmed)</span>}
                    </td>
                    <td className="py-2.5 pr-4">{getStatusBadge(ride)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        className="text-sm font-semibold text-danger underline decoration-danger/40 underline-offset-[3px] hover:decoration-danger"
                        onClick={() => handleDelete(ride._id)}
                        aria-label={`Delete ride from ${ride.from} to ${ride.to}`}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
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
          <span className="tnum text-sm text-soft">Page {page} of {totalPages}</span>
          <Button size="sm" variant="quiet" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminRides;
