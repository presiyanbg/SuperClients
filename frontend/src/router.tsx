import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import {
  createAppQueryClient,
  initializeQueryCachePersistence,
} from "@/lib/query-cache";

export const getRouter = () => {
  const queryClient = createAppQueryClient();
  initializeQueryCachePersistence(queryClient);

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
