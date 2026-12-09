import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getFormOptions } from "./form-options.functions";

export const FORM_OPTIONS_QUERY_KEY = ["form-options"] as const;

/** The shared Services and Tags lists (Settings → Services & tags). */
export function useFormOptions() {
  const getFn = useServerFn(getFormOptions);
  return useQuery({ queryKey: FORM_OPTIONS_QUERY_KEY, queryFn: () => getFn() });
}
