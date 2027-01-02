import { axiosClient } from "./axiosClient";
import { getPackage, isPackageExpired } from "@/lib/packages";
// import { mockRestaurants } from "./mockData";

// let restaurants = [...mockRestaurants]; // in-memory store so admin CRUD feels real in the demo

function delay(data, ms = 450) {
  return new Promise((resolve) =>
    setTimeout(() => resolve(structuredClone(data)), ms),
  );
}

function nextId() {
  return "r" + Math.random().toString(16).slice(2).padEnd(23, "0").slice(0, 23);
}

/** GET /api/vendors?status=&search=&cuisine=&page=&limit= */
export async function getVendors({
  status,
  search,
  page = 1,
  limit = 12,
  // businessType 
} = {}) {
  // Real version:
  try {
    const { data } = await axiosClient.get("/vendors", {
      params: { status, search, page, limit },
    });
    return data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

/** GET /api/vendors/:id */
export async function getVendorById(id) {
  try {
    const { data } = await axiosClient.get(`/vendors/${id}`);
    return data.vendors;
  } catch (error) {
    throw error;
  }
}

/** GET /api/vendors/vendor-menu/:id */
export async function getVendorMenuById(vendorId = id) {
  try {
    const { data } = await axiosClient.get(`/vendors/vendor-menu/${vendorId}`);
    return data.vendors;
  } catch (error) {
    throw error;
  }
}

// A server without the /admin/vendors routes answers 404 with an HTML page,
// while a missing vendor gives a JSON 404.
const isRouteMissing = (error) =>
  error?.response?.status === 404 && typeof error.response.data === "string";

export function getErrorMessage(error) {
  const data = error?.response?.data;
  if (isRouteMissing(error)) {
    return "This needs the latest backend update on the server.";
  }
  return data?.message || data?.msg || error?.message || "Something went wrong";
}

/** GET /api/admin/vendors?status=&package=&packageActive=&search=&page=&limit= */
export async function getAdminVendors(params) {
  try {
    const { data } = await axiosClient.get("/admin/vendors", { params });
    return data;
  } catch (error) {
    if (!isRouteMissing(error)) throw error;
    return getVendorsFromOldBackend(params);
  }
}

/** Older servers: GET /api/vendors returns every vendor, so filter and page here. */
async function getVendorsFromOldBackend({
  status,
  package: pkg,
  packageActive,
  search,
  page = 1,
  limit = 10,
} = {}) {
  const { data } = await axiosClient.get("/vendors");
  const term = (search ?? "").trim().toLowerCase();

  const matches = (data.vendors ?? []).filter((v) => {
    if (status === "blocked" && !v.isBlocked) return false;
    if (status && !["all", "blocked"].includes(status)) {
      if (v.isBlocked || v.verificationStatus !== status) return false;
    }
    if (pkg && pkg !== "all" && getPackage(v.package).value !== pkg) return false;
    if (packageActive && (v.isBlocked || isPackageExpired(v))) return false;
    return (
      !term ||
      [v.businessName, v.businessEmail, v.businessPhone, v.ownerName, v.category].some(
        (field) => String(field ?? "").toLowerCase().includes(term),
      )
    );
  });

  return {
    vendors: matches.slice((page - 1) * limit, page * limit),
    total: matches.length,
    page,
    totalPages: Math.ceil(matches.length / limit) || 1,
    oldBackend: true,
  };
}

/** GET /api/admin/vendors/:id -> { vendor, branches } */
export async function getAdminVendor(id) {
  const { data } = await axiosClient.get(`/admin/vendors/${id}`);
  return data;
}

/**
 * Creates a vendor (no id) or updates one. `data` is FormData with files, or a
 * plain object holding only the fields to change.
 */
export async function saveVendor({ id, data: body }) {
  const { data } = id
    ? await axiosClient.put(`/admin/vendors/${id}`, body)
    : await axiosClient.post("/admin/vendors", body);
  return data;
}

/** DELETE /api/vendors/:id */
export async function deleteVendor(id) {
  try {
    const { data } = await axiosClient.delete(`/vendors/delete/${id}`);
    return data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}
