import { axiosClient } from "./axiosClient";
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

export function getErrorMessage(error) {
  const data = error?.response?.data;
  return data?.message || data?.msg || error?.message || "Something went wrong";
}

/** GET /api/admin/vendors?status=&package=&packageActive=&search=&page=&limit= */
export async function getAdminVendors(params) {
  const { data } = await axiosClient.get("/admin/vendors", { params });
  return data;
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
