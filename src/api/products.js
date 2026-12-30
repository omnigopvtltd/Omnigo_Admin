import { mockProducts, mockRestaurants } from "./mockData";
import { axiosClient } from "./axiosClient";

let token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZhNTBmNTcwYWNhMDFkYThhZDE5YmY1MCIsInJvbGUiOiJ1c2VyIiwiaWF0IjoxNzgzNjkwNjEwLCJleHAiOjE3ODQyOTU0MTB9.qFBxDutfTMQqVrqaPeOgaXCrohxWrPOgTZFceC8VbZU"
let products = [...mockProducts]; // in-memory store so admin CRUD feels real in the demo

function delay(data, ms = 450) {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), ms));
}

function nextId() {
  return "p" + Math.random().toString(16).slice(2).padEnd(23, "0").slice(0, 23);
}

function attachRestaurant(product) {
  const restaurant =
    mockRestaurants.find((r) => r._id === (product.restaurantId?._id ?? product.restaurantId)) ?? null;
  return {
    ...product,
    restaurantId: restaurant
      ? { _id: restaurant._id, name: restaurant.name, logo: restaurant.logo, status: restaurant.status }
      : product.restaurantId,
  };
}

/** GET /api/products?vendorId=&category=&subcategory=&businessType=&status=&isAvailable=&search=&page=&limit= */
export async function getProducts({
  vendorId,
  category,
  subcategory,
  businessType,
  status,
  isAvailable,
  search,
  page = 1,
  limit = 12,
} = {}) {
  try {
    const params = { page, limit };
    if (vendorId) params.vendorId = vendorId;
    if (category && category !== "all") params.category = category;
    if (subcategory && subcategory !== "all") params.subcategory = subcategory;
    if (businessType && businessType !== "all") params.businessType = businessType;
    if (status && status !== "all") params.status = status;
    if (isAvailable !== undefined && isAvailable !== "") params.isAvailable = isAvailable;
    if (search && search.trim()) params.search = search.trim();

    const { data } = await axiosClient.get("/products", { params });
    return data;
  } catch (error) {
    console.error("API CALL FAILED:", error.response ? error.response.data : error.message);
    throw error;
  }
}

/** GET /api/products/:id */
export async function getProductById(id) {
  // Real version: const { data } = await axiosClient.get(`/products/${id}`); return data.product;
  const product = products.find((p) => p._id === id);
  return delay(product ?? null);
}

/** POST /api/products */
export async function createProduct(formData) {
  // Real version: const { data } = await axiosClient.post("/products", payload); return data.product;

  try {
    const { data } = await axiosClient.post("/products/create", formData);
    
    console.log("API RESPONSE DATA:", data); // Check if data is coming
    return data;
    
  } catch (error) {
    console.error("API CALL FAILED:", error.response ? error.response.data : error.message);
    throw error; // Tan-Query (useQuery) ko error batana zaroori hai
  }

  // ==== mock data =====
  // const product = attachRestaurant({
  //   _id: nextId(),
  //   images: [],
  //   addOns: [],
  //   tags: [],
  //   rating: { average: 0, count: 0 },
  //   createdAt: new Date().toISOString(),
  //   ...payload,
  // });
  // products = [product, ...products];
  // return delay(product);
}

/** PUT /api/products/:id */
export async function updateProduct(id, formData) {
  // Real version: const { data } = await axiosClient.put(`/products/${id}`, formData); return data.product;

  try {
    const { data } = await axiosClient.put(`/products/update/${id}`, formData);
    
    console.log("API RESPONSE DATA:", data); // Check if data is coming
    return data;
    
  } catch (error) {
    console.error("API CALL FAILED:", error.response ? error.response.data : error.message);
    throw error; // Tan-Query (useQuery) ko error batana zaroori hai
  }

  // ====== mock data ======
  // products = products.map((p) => (p._id === id ? attachRestaurant({ ...p, ...payload }) : p));
  // return delay(products.find((p) => p._id === id));
}

/** PATCH /api/products/:id/availability */
export async function toggleAvailability(id, isAvailable) {
  const { data } = await axiosClient.patch(`/products/${id}/availability`, { isAvailable }); return data.product;
  
  // products = products.map((p) => (p._id === id ? { ...p, isAvailable } : p));
  // return delay(products.find((p) => p._id === id));
}

/** DELETE /api/products/:id */
export async function deleteProduct(id) {
  // Real version: await axiosClient.delete(`/products/${id}`); return;

  try {
    const { data } = await axiosClient.delete(`/products/delete/${id}`);
    
    console.log("API RESPONSE DATA:", data); // Check if data is coming
    return data;
    
  } catch (error) {
    console.error("API CALL FAILED:", error.response ? error.response.data : error.message);
    throw error; // Tan-Query (useQuery) ko error batana zaroori hai
  }
  // ===== mock data =========
  products = products.filter((p) => p._id !== id);
  return delay({ success: true });
}