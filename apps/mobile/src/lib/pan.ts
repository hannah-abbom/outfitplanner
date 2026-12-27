import { usePanGesture, type PanGestureConfig } from "react-native-gesture-handler";

/**
 * A pan that shares the screen with scrolling. `touch` says which way the browser may still scroll from here. It goes
 * on the gesture as well as on its detector, because the web version of the library forgets the detector's setting
 * the next time the gesture changes, and then nothing under the finger scrolls.
 */
export function usePan(touch: "pan-x" | "pan-y" | "none", config: PanGestureConfig) {
  const whole = Object.assign({ touchAction: touch, runOnJS: true }, config);
  return usePanGesture(whole);
}
