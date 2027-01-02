import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getVendors,
  getVendorById,
  getVendorMenuById,
  getAdminVendors,
  saveVendor,
  deleteVendor,
} from "@/api/vendors";

export function useVendors(filters = {limit: 100, search: '', page: 1}) {
  return useQuery({
    queryKey: ["vendors", filters],
    queryFn: () => getVendors(filters),
    placeholderData: (prev) => prev,
  });
}

export function useVendor(id) {
  return useQuery({
    queryKey: ["vendors", id],
    queryFn: () => getVendorById(id),
    enabled: !!id,
  });
}

export function useVendorMenu(id) {
  return useQuery({
    queryKey: ["vendors", id],
    queryFn: () => getVendorMenuById(id),
    enabled: !!id,
  });
}

export function useAdminVendors(filters) {
  return useQuery({
    queryKey: ["vendors", "admin", filters],
    queryFn: () => getAdminVendors(filters),
    placeholderData: (prev) => prev,
  });
}

/** Creates a vendor when no id is given, otherwise updates it. */
export function useSaveVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveVendor,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["vendors"] }),
  });
}

export function useDeleteVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteVendor,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
      queryClient.invalidateQueries({ queryKey: ["products"] }); // cascading delete on the backend
    },
  });
}