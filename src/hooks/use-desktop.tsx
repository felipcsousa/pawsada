import { useMediaQuery } from "@/hooks/use-mobile";

export function useDesktop() {
  return useMediaQuery("(min-width: 1024px)");
}
