// import { mockOrders } from "./mockData";
import { axiosClient } from "./axiosClient";

function delay(data, ms = 450) {
  return new Promise((resolve) => setTimeout(() => resolve(data), ms));
}

/**
 * GET /orders?status=&search=
 * Filtering happens server-side in the real API; replicated here so the
 * mock behaves the same way the Orders page will once it's wired up.
 */
export async function getOrders({ status, search, page = 1, limit = 10 } = {}) {
  const params = { page, limit };
  if (status && status !== "all") params.status = status;
  if (search && search.trim()) params.search = search.trim();

  const { data } = await axiosClient.get("/orders/all-orders", { params });

  return {
    orders: data.orders ?? [],
    total: data.total ?? data.count ?? (data.orders?.length ?? 0),
    page: data.page ?? 1,
    totalPages: data.totalPages ?? 1,
  };
}
