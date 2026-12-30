import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getDeals,
  createDeal,
  updateDeal,
  toggleDeal,
  deleteDeal,
} from "@/api/deals";

export function useDeals(filters = {}) {
  return useQuery({
    queryKey: ["deals", filters],
    queryFn: () => getDeals(filters),
    placeholderData: (prev) => prev,
  });
}

export function useCreateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createDeal,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deals"] }),
  });
}

export function useUpdateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateDeal(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deals"] }),
  });
}

export function useToggleDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: toggleDeal,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deals"] }),
  });
}

export function useDeleteDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteDeal,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deals"] }),
  });
}
