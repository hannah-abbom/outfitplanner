import type { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MAX_WIDTH, Radius, Space, usePalette } from "@/constants/theme";

/** A card that slides up over the page. Tap outside to close it. */
export function Sheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: c.scrim }} />
      <View style={{ backgroundColor: c.scrim }}>
        <View
          style={{
            width: "100%",
            maxWidth: MAX_WIDTH,
            alignSelf: "center",
            backgroundColor: c.paper,
            borderTopLeftRadius: Radius.lg,
            borderTopRightRadius: Radius.lg,
            padding: Space.xl,
            paddingBottom: Math.max(insets.bottom, 12) + Space.lg,
            gap: Space.md,
          }}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}
