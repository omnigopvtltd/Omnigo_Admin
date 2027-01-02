import { axiosClient } from "./axiosClient";

export async function getCampaigns({
  search,
  isActive,
  campaignType,
  includeExpired = "true",
  page = 1,
  limit = 10,
} = {}) {
  const params = { page, limit, includeExpired };
  if (search && search.trim()) params.search = search.trim();
  if (isActive !== undefined && isActive !== "all" && isActive !== "") {
    params.isActive = isActive;
  }
  if (campaignType && campaignType !== "all") params.campaignType = campaignType;

  const { data } = await axiosClient.get("/campaigns", { params });
  return data;
}

export async function createCampaign(payload) {
  const { data } = await axiosClient.post("/campaigns", payload);
  return data;
}

export async function updateCampaign(id, payload) {
  const { data } = await axiosClient.put(`/campaigns/${id}`, payload);
  return data;
}

export async function toggleCampaign(id) {
  const { data } = await axiosClient.patch(`/campaigns/${id}`);
  return data;
}

export async function deleteCampaign(id) {
  const { data } = await axiosClient.delete(`/campaigns/delete/${id}`);
  return data;
}
