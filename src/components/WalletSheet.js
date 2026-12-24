import React, { useEffect, useRef } from "react";
import { View, Text, Modal, Pressable, Animated, Easing, ScrollView, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { T, FONT, tone as toneFor } from "../lib/theme";
import { walletName } from "../lib/walletadd";
import CafeAvatar from "./CafeAvatar";
import StampRow from "./StampRow";
import WalletButton from "./WalletButton";

// "Vill du ha kortet i Google Wallet också?" (v23). Kommer efter en stämpel, en gång per kort.
//   card     — kortet (null = stängd)
//   onAdded  — Wallet öppnades
//   onNo     — "Nej tack": fråga aldrig mer
//   onClose  — stängd utan svar
export default function WalletSheet({ card, onAdded, onNo, onClose }) {
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!card) return;
    rise.setValue(0);
    Animated.timing(rise, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [card && card.slug]);
  if (!card) return null;

  const t = toneFor(card.ink);
  const needed = Math.max(1, card.needed || 1);
  const stamps = Math.max(0, Math.min(card.stamps || 0, needed));

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable accessibilityLabel="Stäng" onPress={onClose} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: T.scrim }} />
        <Animated.View style={{
          maxHeight: Dimensions.get("window").height * 0.92,
          backgroundColor: T.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28,
          transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }],
        }}>
          <View style={{ alignItems: "center", paddingTop: 10 }}>
            <View style={{ width: 32, height: 4, borderRadius: 2, backgroundColor: T.outline }} />
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 + insets.bottom }}>
            {/* Kortet som det ser ut i Wallet: butikens färg överst och stämplarna under */}
            <View accessible accessibilityLabel={card.name + ", " + stamps + " av " + needed + " stämplar"}
              style={{ alignSelf: "center", width: "100%", maxWidth: 320, borderRadius: 24, overflow: "hidden", backgroundColor: t.container }}>
              <View style={{ paddingVertical: 14, paddingHorizontal: 16, backgroundColor: t.primary, flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.light, alignItems: "center", justifyContent: "center" }}>
                  <CafeAvatar cafe={card} size={32} color={t.primary} fontSize={14} />
                </View>
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.title, fontSize: 18, lineHeight: 24, color: "#FFFFFF" }}>{card.name}</Text>
                <Text style={{ fontFamily: FONT.semibold, fontSize: 15, color: "#FFFFFF" }}>{stamps} av {needed}</Text>
              </View>
              <View style={{ paddingVertical: 14, paddingHorizontal: 16, alignItems: "center" }}>
                <StampRow total={needed} filled={stamps} tone={t} size={needed > 10 ? 18 : needed > 8 ? 22 : 28} gap={needed > 8 ? 6 : 8} marks={[...(card.tiers || []).map((x) => x.at - 1), needed - 1]} />
              </View>
            </View>

            <Text accessibilityRole="header" style={{ marginTop: 20, fontFamily: FONT.title, fontSize: 24, lineHeight: 30, color: T.ink, textAlign: "center" }}>
              Vill du ha kortet i {walletName()} också?
            </Text>
            <Text style={{ marginTop: 8, marginBottom: 20, fontFamily: FONT.regular, fontSize: 16, lineHeight: 23, color: T.inkSoft, textAlign: "center" }}>
              Du stämplar i appen som vanligt. Kortet i Wallet visar samma stämplar.
            </Text>
            <WalletButton slug={card.slug} onOpened={onAdded} />
            <Pressable onPress={onNo} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 14, height: 52, borderRadius: 26, backgroundColor: T.container, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.88 : 1 })}>
              <Text style={{ fontFamily: FONT.semibold, fontSize: 16, color: T.ink }}>Nej tack</Text>
            </Pressable>
            <Text style={{ marginTop: 12, fontFamily: FONT.regular, fontSize: 13, lineHeight: 19, color: T.inkSoft, textAlign: "center" }}>
              Ångrar du dig finns knappen på ställets sida under Ställen.
            </Text>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
