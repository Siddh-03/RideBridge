import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { MapPin, Loader2 } from "lucide-react";

/**
 * LocationAutocomplete — Uses the free Photon API (OpenStreetMap)
 * No API key required. Biased toward India.
 * Dropdown renders via portal to avoid z-index / overflow clipping issues.
 */
const LocationAutocomplete = ({
  value,
  onChange,
  placeholder = "Enter location...",
  icon,
  iconColor = "text-cyan-400",
  className = "",
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [inputValue, setInputValue] = useState(value || "");
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  // Sync external value changes
  useEffect(() => {
    setInputValue(value || "");
  }, [value]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Update dropdown position when showing
  const updateDropdownPosition = useCallback(() => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
      });
    }
  }, []);

  useEffect(() => {
    if (showDropdown) {
      updateDropdownPosition();
      window.addEventListener("scroll", updateDropdownPosition, true);
      window.addEventListener("resize", updateDropdownPosition);
      return () => {
        window.removeEventListener("scroll", updateDropdownPosition, true);
        window.removeEventListener("resize", updateDropdownPosition);
      };
    }
  }, [showDropdown, updateDropdownPosition]);

  const fetchSuggestions = useCallback(async (query) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    setIsLoading(true);
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
        query
      )}&limit=5&lat=20.5937&lon=78.9629&lang=en`;

      const res = await fetch(url);
      const data = await res.json();

      if (data.features && data.features.length > 0) {
        const results = data.features.map((feature) => {
          const props = feature.properties;
          const parts = [
            props.name,
            props.city || props.district,
            props.state,
          ].filter(Boolean);
          const unique = [...new Set(parts)];
          return {
            display: unique.join(", "),
            name: props.name || "",
            city: props.city || props.district || "",
            state: props.state || "",
          };
        });
        setSuggestions(results);
        setShowDropdown(true);
      } else {
        setSuggestions([]);
        setShowDropdown(false);
      }
    } catch (error) {
      console.error("Photon API error:", error);
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputValue(val);
    onChange(val);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 300);
  };

  const handleSelect = (suggestion) => {
    setInputValue(suggestion.display);
    onChange(suggestion.display);
    setShowDropdown(false);
    setSuggestions([]);
  };

  const IconComponent = icon || MapPin;

  const dropdown =
    showDropdown && suggestions.length > 0
      ? createPortal(
          <div
            style={{
              position: "fixed",
              top: dropdownPos.top,
              left: dropdownPos.left,
              width: dropdownPos.width,
              zIndex: 9999,
            }}
            className="bg-[#0f1729] border border-white/10 rounded-xl shadow-2xl shadow-black/50 overflow-hidden"
          >
            {suggestions.map((suggestion, idx) => (
              <button
                key={idx}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(suggestion);
                }}
                className="w-full px-4 py-2.5 text-left hover:bg-white/[0.06] transition-colors flex items-center gap-3 border-b border-white/5 last:border-0"
              >
                <MapPin className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm text-white truncate">
                    {suggestion.name}
                  </p>
                  {(suggestion.city || suggestion.state) && (
                    <p className="text-xs text-slate-500 truncate">
                      {[suggestion.city, suggestion.state]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <IconComponent
        className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${iconColor} pointer-events-none`}
        style={{ zIndex: 1 }}
      />
      <input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onFocus={() => {
          if (suggestions.length > 0) setShowDropdown(true);
          updateDropdownPosition();
        }}
        placeholder={placeholder}
        className="input-field pl-10"
        autoComplete="off"
      />

      {isLoading && (
        <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 animate-spin pointer-events-none" />
      )}

      {dropdown}
    </div>
  );
};

export default LocationAutocomplete;
