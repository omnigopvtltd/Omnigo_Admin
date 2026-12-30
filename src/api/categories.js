import { axiosClient } from "./axiosClient";

export async function getCategories({ status, search, page, limit } = {}) {
  try {
    const params = {};
    if (status && status !== "all") params.status = status;
    if (search && search.trim()) params.search = search.trim();
    if (page !== undefined) params.page = page;
    if (limit !== undefined) params.limit = limit;

    const { data } = await axiosClient.get("/categories", { params });

    return {
      categories: data.data ?? [],
      total: data.total ?? data.count ?? (data.data?.length ?? 0),
      page: data.page ?? 1,
      totalPages: data.totalPages ?? 1,
    };
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

export async function getCategoryById(id) {
  try {
    const { data } = await axiosClient.get(`/categories/${id}`);

    console.log("API RESPONSE DATA:", data);
    return data.data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error; 
  }
}

export async function createCategory(payload) {
  try {
    const { data } = await axiosClient.post(`/categories/create`, payload);

    console.log("API RESPONSE DATA:", data);
    return data.data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

export async function updateCategory(id, payload) {
  try {
    const { data } = await axiosClient.put(`/categories/update/${id}`, payload);

    console.log("API RESPONSE DATA:", data);
    return data.data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

export async function deleteCategory(id) {
  try {
    const { data } = await axiosClient.delete(`/categories/delete/${id}`);

    console.log("API RESPONSE DATA:", data);
    return data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

export async function reorderCategories(orderedIds) {
  try {
    const { data } = await axiosClient.put("/categories/reorder", {
      orderedIds,
    });

    console.log("API RESPONSE DATA:", data);
    return data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error; 
  }
}

// Sub-Category Services
export async function getSubCategories() {
  try {
    const { data } = await axiosClient.get(`/subcategories`);

    console.log("API RESPONSE DATA:", data);
    return data.data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

export async function getSubCategoriesByCategory(categoryId) {
  try {
    const { data } = await axiosClient.get(
      `/categories/${categoryId}/subcategories`,
    );

    console.log("API RESPONSE DATA:", data);
    return data.data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

export async function createSubCategory(payload) {
  try {
    const { data } = await axiosClient.post(`/subcategories/create`, payload);

    console.log("API RESPONSE DATA:", data);
    return data.data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

export async function updateSubCategory(subId, payload) {
  try {
    const { data } = await axiosClient.put(
      `/subcategories/update/${subId}`,
      payload,
    );

    console.log("API RESPONSE DATA:", data);
    return data.data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}

export async function deleteSubCategory(subId) {
  try {
    const { data } = await axiosClient.delete(`/subcategories/delete/${subId}`);

    console.log("API RESPONSE DATA:", data);
    return data;
  } catch (error) {
    console.error(
      "API CALL FAILED:",
      error.response ? error.response.data : error.message,
    );
    throw error;
  }
}
