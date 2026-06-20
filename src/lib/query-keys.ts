/** Central TanStack Query keys so views and mutations invalidate consistently. */
export const queryKeys = {
  dashboard: ["dashboard"] as const,
  guards: ["guards"] as const,
  guard: (id: string) => ["guard", id] as const,
};
