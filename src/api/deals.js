import { axiosClient } from "./axiosClient";

export async function getDeals({
  search,
  isActive,
  dealType,
  includeExpired = "true",
  page = 1,
  limit = 10,
} = {}) {
  const params = { page, limit, includeExpired };
  if (search && search.trim()) params.search = search.trim();
  if (isActive !== undefined && isActive !== "all" && isActive !== "") {
    params.isActive = isActive;
  }
  if (dealType && dealType !== "all") params.dealType = dealType;

  const { data } = await axiosClient.get("/deals", { params });
  return data;
}

export async function createDeal(payload) {
  const { data } = await axiosClient.post("/deals", payload);
  return data;
}

export async function updateDeal(id, payload) {
  const { data } = await axiosClient.put(`/deals/${id}`, payload);
  return data;
}

export async function toggleDeal(id) {
  const { data } = await axiosClient.patch(`/deals/${id}`);
  return data;
}

export async function deleteDeal(id) {
  const { data } = await axiosClient.delete(`/deals/delete/${id}`);
  return data;
}
