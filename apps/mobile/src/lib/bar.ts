import { useSafeAreaInsets } from "react-native-safe-area-context";

/** How much of the bottom of the screen the floating tab bar covers. */
export function useBarHeight(): number {
  return 64 + Math.max(useSafeAreaInsets().bottom, 20);
}
