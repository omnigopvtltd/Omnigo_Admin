import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCategories, createCategory, updateCategory, deleteCategory, reorderCategories,
  createSubCategory, updateSubCategory, deleteSubCategory,
} from "@/api/categories";
import { useSocket } from "@/hooks/useSocket";

export function useCategories(params = {}) {
  const queryClient = useQueryClient();
  const { socket, status, connect } = useSocket(null, "/");

  useEffect(() => {
    connect();
  }, [connect]);

  // Real-Time Socket Listener
  useEffect(() => {
    if (!socket || status !== "connected") return;

    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    };

    socket.on("category:created", refresh);
    socket.on("category:updated", refresh);
    socket.on("category:deleted", refresh);
    socket.on("categories:reordered", refresh);

    return () => {
      socket.off("category:created", refresh);
      socket.off("category:updated", refresh);
      socket.off("category:deleted", refresh);
      socket.off("categories:reordered", refresh);
    };
  }, [socket, status, queryClient]);

  return useQuery({
    queryKey: ["categories", params],
    queryFn: () => getCategories(params),
    placeholderData: (prev) => prev,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => updateCategory(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useReorderCategories() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reorderCategories,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useCreateSubCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSubCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useUpdateSubCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ subId, payload }) => updateSubCategory(subId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useDeleteSubCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSubCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
}