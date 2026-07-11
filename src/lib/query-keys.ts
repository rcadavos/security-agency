/** Central TanStack Query keys so views and mutations invalidate consistently. */
export const queryKeys = {
  dashboard: ["dashboard"] as const,
  guards: ["guards"] as const,
  guard: (id: string) => ["guard", id] as const,
  clients: ["clients"] as const,
  client: (id: string) => ["client", id] as const,
  posts: ["posts"] as const,
  post: (id: string) => ["post", id] as const,
  ddos: ["ddos"] as const,
  ddo: (id: string) => ["ddo", id] as const,
  incidents: ["incidents"] as const,
  incident: (id: string) => ["incident", id] as const,
};
