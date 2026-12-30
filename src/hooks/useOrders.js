import { useQuery } from "@tanstack/react-query";
import { getOrders } from "@/api/orders";

export function useOrders({ status, search, page = 1, limit = 10 } = {}) {
  return useQuery({
    queryKey: ["orders", { status, search, page, limit }],
    queryFn: () => getOrders({ status, search, page, limit }),
    placeholderData: (prev) => prev,
  });
}
