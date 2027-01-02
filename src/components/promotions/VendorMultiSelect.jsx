import { useEffect, useRef, useState } from "react";
import { Search, X, Check, ChevronsUpDown, Store } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useVendors } from "@/hooks/useVendors";
import { getAdminVendors, getErrorMessage } from "@/api/vendors";
import { PACKAGES } from "@/lib/packages";

export function VendorMultiSelect({
  selectedIds = [],
  onChange,
  initialSelectedVendors = [],
  placeholder = "Search and select vendors...",
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [vendorCache, setVendorCache] = useState(() => {
    const map = {};
    (initialSelectedVendors || []).forEach((v) => {
      if (v && typeof v === "object" && v._id) {
        map[v._id] = v;
      }
    });
    return map;
  });
  const [packageMessage, setPackageMessage] = useState(null);
  const [loadingPackage, setLoadingPackage] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isFetching } = useVendors({
    search: debouncedSearch,
    page: 1,
    limit: 25,
  });
  const vendors = data?.vendors ?? [];

  useEffect(() => {
    if (!vendors.length) return;
    setVendorCache((prev) => {
      const next = { ...prev };
      vendors.forEach((v) => {
        if (v?._id) next[v._id] = v;
      });
      return next;
    });
  }, [vendors]);

  useEffect(() => {
    if (!initialSelectedVendors?.length) return;
    setVendorCache((prev) => {
      const next = { ...prev };
      initialSelectedVendors.forEach((v) => {
        if (v && typeof v === "object" && v._id) next[v._id] = v;
      });
      return next;
    });
  }, [initialSelectedVendors]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  function toggleVendor(vendor) {
    const exists = selectedIds.includes(vendor._id);
    if (exists) {
      onChange(selectedIds.filter((id) => id !== vendor._id));
    } else {
      setVendorCache((prev) => ({ ...prev, [vendor._id]: vendor }));
      onChange([...selectedIds, vendor._id]);
    }
  }

  function removeId(id) {
    onChange(selectedIds.filter((x) => x !== id));
  }

  function selectAllVisible() {
    const merged = new Set(selectedIds);
    vendors.forEach((v) => merged.add(v._id));
    onChange(Array.from(merged));
  }

  // Adds every vendor currently on a package, skipping blocked and expired ones.
  async function addPackageVendors(pkg) {
    setLoadingPackage(pkg.value);
    setPackageMessage(null);
    try {
      const { vendors: matches, total } = await getAdminVendors({
        package: pkg.value,
        packageActive: true,
        limit: 1000,
      });
      setVendorCache((prev) => ({
        ...prev,
        ...Object.fromEntries(matches.map((v) => [v._id, v])),
      }));
      onChange(Array.from(new Set([...selectedIds, ...matches.map((v) => v._id)])));
      setPackageMessage(
        total > matches.length
          ? `Added the first ${matches.length} of ${total} ${pkg.label} vendors.`
          : `${matches.length} active ${pkg.label} vendor${matches.length === 1 ? "" : "s"} found.`,
      );
    } catch (err) {
      setPackageMessage(getErrorMessage(err));
    } finally {
      setLoadingPackage(null);
    }
  }

  const maxVisibleTags = 5;
  const visibleTags = selectedIds.slice(0, maxVisibleTags);
  const hiddenCount = Math.max(0, selectedIds.length - maxVisibleTags);

  return (
    <div ref={containerRef} className="relative space-y-2">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-muted-foreground">Add everyone on:</span>
        {PACKAGES.map((pkg) => (
          <button
            key={pkg.value}
            type="button"
            disabled={loadingPackage !== null}
            onClick={() => addPackageVendors(pkg)}
            className="rounded-full border border-input px-2.5 py-1 font-medium hover:bg-secondary disabled:opacity-50"
          >
            {pkg.label}
          </button>
        ))}
        {packageMessage && (
          <span role="status" className="text-muted-foreground">{packageMessage}</span>
        )}
      </div>

      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className={selectedIds.length ? "text-foreground" : "text-muted-foreground"}>
          {selectedIds.length
            ? `${selectedIds.length} vendor${selectedIds.length > 1 ? "s" : ""} selected`
            : placeholder}
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {/* Selected chips summary */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleTags.map((id) => {
            const v = vendorCache[id];
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-md bg-navy/10 px-2 py-0.5 text-xs font-medium text-navy"
              >
                {v?.businessName || v?.name || "Vendor"}
                <button
                  type="button"
                  onClick={() => removeId(id)}
                  className="rounded hover:bg-navy/20"
                  aria-label="Remove vendor"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
          {hiddenCount > 0 && (
            <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
              +{hiddenCount} more
            </span>
          )}
          <button
            type="button"
            onClick={() => onChange([])}
            className="ml-auto text-xs text-muted-foreground underline hover:text-foreground"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Searchable Dropdown Popover */}
      {open && (
        <div className="z-50 mt-1 w-full rounded-lg border border-border bg-background shadow-lg">
          <div className="border-b border-border p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendors by name, type, or email..."
                className="h-8 pl-8 text-xs"
                autoFocus
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
              <span>
                {isFetching
                  ? "Searching..."
                  : `Showing ${vendors.length}${data?.total ? ` of ${data.total}` : ""} vendors`}
              </span>
              {vendors.length > 0 && (
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="font-medium text-navy hover:underline"
                >
                  Select visible
                </button>
              )}
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto p-1">
            {vendors.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                {isFetching ? "Loading vendors..." : "No vendors match your search."}
              </div>
            ) : (
              vendors.map((v) => {
                const checked = selectedIds.includes(v._id);
                return (
                  <button
                    key={v._id}
                    type="button"
                    onClick={() => toggleVendor(v)}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                      checked ? "bg-navy/10 text-foreground" : "hover:bg-secondary/70"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? "border-navy bg-navy text-white"
                            : "border-input bg-background"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <Store className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {v.businessName || v.name || "Unnamed Vendor"}
                        </p>
                        {(v.businessType || v.businessEmail) && (
                          <p className="truncate text-[11px] text-muted-foreground capitalize">
                            {[v.businessType, v.businessEmail].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
