import { isServer, QueryClient } from "@tanstack/react-query";

/**
 * One QueryClient per request on the server, a singleton in the browser
 * (the Next.js App Router pattern). Data is fetched server-side in RSC and
 * passed to `useQuery` as `initialData`, so a modest staleTime avoids an
 * immediate refetch on hydration.
 */
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  if (isServer) return makeQueryClient();
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}
