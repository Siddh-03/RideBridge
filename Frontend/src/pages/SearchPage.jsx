import React, { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  DollarSign,
  Users,
  Car,
  Filter,
  Star,
  MessageCircle,
  Loader2,
  X,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { toast } from "@/components/ui/use-toast";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";
import { useSearchParams } from "react-router-dom";

const SearchPage = () => {
  const { user } = useAuth();
  const { openChat } = useChat();
  const [searchParams, setSearchParams] = useSearchParams();

  // Read initial values from URL
  const [from, setFrom] = useState(searchParams.get("from") || "");
  const [to, setTo] = useState(searchParams.get("to") || "");
  const [date, setDate] = useState(searchParams.get("date") || "");
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [priceRange, setPriceRange] = useState([0, ""]);
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [sortBy, setSortBy] = useState("price");

  // Auto-search on page load if URL has params
  const doSearch = useCallback(async (searchFrom, searchTo, searchDate) => {
    if (!searchFrom && !searchTo) return;
    setLoading(true);
    setHasSearched(true);
    try {
      const params = {};
      if (searchFrom) params.from = searchFrom;
      if (searchTo) params.to = searchTo;
      if (searchDate) params.date = searchDate;
      const response = await api.get("/rides/search", { params });
      setRides(response.data);
    } catch (error) {
      toast({
        title: "Search Failed",
        description: error.response?.data?.message || "Could not search rides.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Run search on mount if URL has params
  useEffect(() => {
    const urlFrom = searchParams.get("from") || "";
    const urlTo = searchParams.get("to") || "";
    const urlDate = searchParams.get("date") || "";
    if (urlFrom || urlTo) {
      doSearch(urlFrom, urlTo, urlDate);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!from && !to) {
      toast({ title: "Enter at least a from or to location", variant: "destructive" });
      return;
    }
    // Update URL params (persists on refresh)
    const params = {};
    if (from) params.from = from;
    if (to) params.to = to;
    if (date) params.date = date;
    setSearchParams(params);
    await doSearch(from, to, date);
  };

  const handleBookRide = async (rideId) => {
    if (!user) {
      toast({ title: "Please log in first", variant: "destructive" });
      return;
    }
    try {
      await api.post("/bookings", { rideId });
      toast({ title: "Request Sent!", description: "The driver will be notified. You'll hear back soon." });
    } catch (error) {
      toast({
        title: "Request Failed",
        description: error.response?.data?.message || "Something went wrong.",
        variant: "destructive",
      });
    }
  };

  // Filter and sort rides
  const filteredRides = rides
    .filter((ride) => {
      if (vehicleFilter && ride.vehicleType !== vehicleFilter) return false;
      if (ride.price < (Number(priceRange[0]) || 0)) return false;
      if (priceRange[1] !== "" && ride.price > Number(priceRange[1])) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "price") return a.price - b.price;
      if (sortBy === "seats") return b.availableSeats - a.availableSeats;
      if (sortBy === "date") return new Date(a.date) - new Date(b.date);
      return 0;
    });

  return (
    <>
      <Helmet>
        <title>Find Rides - RideBridge</title>
        <meta name="description" content="Search and find shared rides on your route." />
      </Helmet>

      <div className="container mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Find a Ride</h1>
          <p className="text-slate-400">Search for rides on your route and connect with fellow commuters.</p>
        </motion.div>

        {/* Search Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 mb-6"
        >
          <form onSubmit={handleSearch}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <LocationAutocomplete
                value={from}
                onChange={(val) => setFrom(val)}
                placeholder="From..."
                icon={MapPin}
                iconColor="text-cyan-400"
              />
              <LocationAutocomplete
                value={to}
                onChange={(val) => setTo(val)}
                placeholder="To..."
                icon={MapPin}
                iconColor="text-teal-400"
              />
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
              <Button
                type="submit"
                className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-semibold h-[46px]"
                disabled={loading}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Search className="w-4 h-4 mr-2" />Search</>}
              </Button>
            </div>
          </form>
        </motion.div>

        {/* Results Header */}
        {hasSearched && !loading && filteredRides.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-between items-center mb-4">
            <p className="text-sm text-slate-400">
              <span className="text-white font-semibold">{filteredRides.length}</span> ride{filteredRides.length !== 1 && "s"} found
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/8 rounded-lg text-sm text-slate-300 hover:bg-white/8 transition-colors"
              >
                <Filter className="w-3.5 h-3.5" />Filters
              </button>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input-field text-sm cursor-pointer" style={{ width: 'auto' }}>
                <option value="price">Sort: Price</option>
                <option value="seats">Sort: Seats</option>
                <option value="date">Sort: Date</option>
              </select>
            </div>
          </motion.div>
        )}

        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="glass-card p-5 mb-4 overflow-hidden"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5 font-medium">Vehicle Type</label>
                  <select value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)} className="input-field">
                    <option value="">All Vehicles</option>
                    <option value="car">Car</option>
                    <option value="bike">Bike</option>
                    <option value="auto">Auto</option>
                    <option value="suv">SUV</option>
                    <option value="van">Van</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5 font-medium">Min Price (₹)</label>
                  <input type="number" value={priceRange[0]} onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])} className="input-field" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5 font-medium">Max Price (₹)</label>
                  <input type="number" value={priceRange[1]} onChange={(e) => setPriceRange([priceRange[0], e.target.value === "" ? "" : Number(e.target.value)])} placeholder="No limit" min="0" className="input-field" />
                </div>
              </div>
              <div className="flex justify-end mt-3">
                <button onClick={() => { setVehicleFilter(""); setPriceRange([0, ""]); }} className="text-xs text-slate-400 hover:text-cyan-400 transition-colors">
                  Reset Filters
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        {!hasSearched ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-16 text-center">
            <Search className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Search for Rides</h3>
            <p className="text-slate-400 text-sm">Enter your route above to find rides in your direction.</p>
          </motion.div>
        ) : loading ? (
          <div className="glass-card p-16 flex justify-center"><Loader2 className="w-8 h-8 text-cyan-400 animate-spin" /></div>
        ) : filteredRides.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-16 text-center">
            <Car className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">No rides found</h3>
            <p className="text-slate-400 text-sm">Try different locations or dates.</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {filteredRides.map((ride, index) => (
              <RideCard key={ride._id} ride={ride} index={index} onBookRequest={handleBookRide} currentUserId={user?._id} />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

// ========== RIDE CARD ==========
const RideCard = ({ ride, index, onBookRequest, currentUserId }) => {
  const isOwnRide = ride.driver?._id === currentUserId;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="glass-card p-5"
    >
      <div className="flex flex-col md:flex-row md:items-center gap-5">
        {/* Route */}
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="flex flex-col items-center pt-1">
            <div className="route-dot" />
            <div className="route-line" />
            <div className="route-dot destination" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-medium truncate">{ride.from}</p>
            <p className="text-xs text-slate-500 my-1">→</p>
            <p className="text-white font-medium truncate">{ride.to}</p>
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-wrap items-center gap-3 md:gap-5 text-sm">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Calendar className="w-3.5 h-3.5" />
            <span>{new Date(ride.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>{ride.time}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-teal-400" />
            <span className="text-white font-semibold">₹{ride.price}</span>
            <span className="text-slate-500 text-xs">/seat</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Users className="w-3.5 h-3.5" />
            <span>{ride.availableSeats} {ride.availableSeats === 1 ? "seat" : "seats"}</span>
          </div>
          <span className="badge badge-teal capitalize text-xs">{ride.vehicleType}</span>
        </div>

        {/* Driver & Action */}
        <div className="flex items-center justify-between md:justify-end gap-4 md:min-w-[220px]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-cyan-400/10 border border-cyan-400/20 rounded-full flex items-center justify-center">
              <span className="text-cyan-400 font-semibold text-sm">
                {ride.driver?.name?.charAt(0)?.toUpperCase() || "?"}
              </span>
            </div>
            <div>
              <p className="text-white text-sm font-medium">{ride.driver?.name || "Driver"}</p>
              {ride.driver?.rating && (
                <div className="flex items-center gap-1">
                  <Star className="w-3 h-3 text-amber-400 fill-current" />
                  <span className="text-xs text-slate-400">{ride.driver.rating.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>

          {isOwnRide ? (
            <span className="text-xs text-slate-500 italic">Your ride</span>
          ) : (
            <Button
              onClick={() => onBookRequest(ride._id)}
              size="sm"
              className="bg-cyan-400/10 text-cyan-400 hover:bg-cyan-400/20 border border-cyan-400/20 text-xs font-medium"
            >
              <Send className="w-3.5 h-3.5 mr-1.5" />
              Request Ride
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default SearchPage;
