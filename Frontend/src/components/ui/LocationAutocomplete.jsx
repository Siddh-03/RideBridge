import React, { useState, useRef, useEffect, useCallback, useId } from "react";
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
  iconColor = "text-soft",
  className = "",
  id,
  name,
  ariaLabel,
  required = false,
  onSelectPlace,
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [inputValue, setInputValue] = useState(value || "");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  const debounceRef = useRef(null);
  const requestRef = useRef(0);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const listId = useId();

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

  // Stop any pending lookup when the field goes away
  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      requestRef.current += 1;
    },
    []
  );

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
    if (!query || query.trim().length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    // Ignore answers that arrive after a newer keystroke
    const requestId = ++requestRef.current;
    setIsLoading(true);
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
        query
      )}&limit=5&lat=20.5937&lon=78.9629&lang=en`;

      const res = await fetch(url);
      const data = await res.json();
      if (requestId !== requestRef.current) return;

      const results = (data.features || []).map((feature) => {
        const props = feature.properties;
        const parts = [props.name, props.city || props.district, props.state].filter(Boolean);
        const unique = [...new Set(parts)];
        const coords = feature.geometry?.coordinates;
        return {
          coords: Array.isArray(coords) ? { lon: coords[0], lat: coords[1] } : null,
          display: unique.join(", "),
          name: props.name || "",
          city: props.city || props.district || "",
          state: props.state || "",
        };
      });
      setSuggestions(results);
      setActiveIndex(-1);
      // A slow answer must not reopen the list after the field has lost focus
      setShowDropdown(results.length > 0 && document.activeElement === inputRef.current);
    } catch (error) {
      // Suggestions are a convenience; typing a place by hand still works
      if (requestId === requestRef.current) setSuggestions([]);
    } finally {
      if (requestId === requestRef.current) setIsLoading(false);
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
    // Lets callers reuse the coordinates, e.g. for the fare estimator
    if (onSelectPlace) onSelectPlace({ label: suggestion.display, coords: suggestion.coords });
    setShowDropdown(false);
    setSuggestions([]);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setShowDropdown(false);
    }
  };

  const IconComponent = icon || MapPin;
  const isOpen = showDropdown && suggestions.length > 0;

  const dropdown = isOpen
    ? createPortal(
        <ul
          id={listId}
          role="listbox"
          style={{
            position: "fixed",
            top: dropdownPos.top,
            left: dropdownPos.left,
            width: dropdownPos.width,
            zIndex: 9999,
          }}
          className="overflow-hidden rounded-md border border-line bg-white shadow-float"
        >
          {suggestions.map((suggestion, idx) => (
            <li
              key={`${suggestion.display}-${idx}`}
              id={`${listId}-option-${idx}`}
              role="option"
              aria-selected={idx === activeIndex}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(suggestion);
              }}
              onMouseEnter={() => setActiveIndex(idx)}
              className={`flex w-full cursor-pointer items-center gap-3 border-b border-line px-3 py-2.5 text-left last:border-0 ${
                idx === activeIndex ? "bg-surface" : ""
              }`}
            >
              <MapPin className="h-4 w-4 flex-shrink-0 text-soft" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{suggestion.name}</p>
                {(suggestion.city || suggestion.state) && (
                  <p className="truncate text-xs text-soft">
                    {[suggestion.city, suggestion.state].filter(Boolean).join(", ")}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>,
        document.body
      )
    : null;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <IconComponent
        className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${iconColor}`}
        style={{ zIndex: 1 }}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
        }
        required={required}
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (suggestions.length > 0) setShowDropdown(true);
          updateDropdownPosition();
        }}
        onBlur={() => setShowDropdown(false)}
        placeholder={placeholder}
        className="input-field pl-10 pr-9"
        autoComplete="off"
      />

      {isLoading && (
        <Loader2
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-soft"
          aria-hidden="true"
        />
      )}

      {dropdown}
    </div>
  );
};

export default LocationAutocomplete;
