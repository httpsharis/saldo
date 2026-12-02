import { useAuth } from "@clerk/expo";
import { createSupabaseClient } from "@shared/lib/supabase";
import { useLayoutEffect, useMemo, useRef } from "react";

export function useSupabase() {
  const { getToken, userId } = useAuth();
  const getTokenRef = useRef(getToken);

  // @clerk/expo's useAuth returns a new getToken closure on every render;
  // keeping it in a ref prevents recreating the Supabase client (and re-running
  // downstream effects like useUserSync) on unrelated renders.
  useLayoutEffect(() => {
    getTokenRef.current = getToken;
  });

  const client = useMemo(() => {
    return createSupabaseClient(async () => {
      try {
        // First attempt using the custom "supabase" template if configured in Clerk
        const token = await getTokenRef.current({ template: "supabase" });
        if (token) return token;
      } catch {
        // Fall back to standard session token containing Clerk sub claim
      }

      try {
        return await getTokenRef.current();
      } catch (err: unknown) {
        console.error(
          "[useSupabase] Failed to retrieve Clerk token:",
          err instanceof Error ? err.message : "token retrieval error",
        );
        return null;
      }
    });
  }, [userId]);

  return client;
}