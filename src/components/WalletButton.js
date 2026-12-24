import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator, Linking } from "react-native";
import { SvgXml } from "react-native-svg";
import * as Haptics from "expo-haptics";
import { T, FONT } from "../lib/theme";
import { addToWallet } from "../lib/supabase";
import { walletPlatform, walletName, walletAddError } from "../lib/walletadd";
import { GOOGLE_WALLET_SV } from "../lib/walletbadge";

// Knappen som lägger till kortet i telefonens Wallet (v23).
//   slug     — kortet
//   onOpened — Wallet öppnades
export default function WalletButton({ slug, onOpened }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const apple = walletPlatform() === "apple";

  const add = async () => {
    if (busy) return;
    Haptics.selectionAsync();
    setBusy(true); setError(null);
    const r = await addToWallet(slug, walletPlatform());
    if (!alive.current) return;   // arket stängdes medan kortet gjordes: öppna inget i efterhand
    let err = r.ok ? null : r.error;
    if (r.ok) { try { await Linking.openURL(r.url); } catch { err = "open"; } }
    if (!alive.current) return;
    setBusy(false);
    if (err) { setError(err); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); return; }
    if (onOpened) onOpened();
  };

  return (
    <View style={{ alignItems: "center" }}>
      <Pressable onPress={add} disabled={busy} accessibilityRole="button" accessibilityLabel={apple ? "Lägg till i Apple Wallet" : "Lägg till i Google Wallet"}
        accessibilityState={{ busy, disabled: busy }} style={({ pressed }) => ({ opacity: busy ? 0.45 : pressed ? 0.85 : 1 })}>
        {apple ? (
          // Apples officiella märke ska in här innan Apple Wallet slås på för alla (apple_wallet_live)
          <View style={{ height: 50, paddingHorizontal: 28, borderRadius: 25, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: FONT.semibold, fontSize: 16, color: "#FFFFFF" }}>Lägg till i Apple Wallet</Text>
          </View>
        ) : (
          <SvgXml xml={GOOGLE_WALLET_SV.xml} width={GOOGLE_WALLET_SV.width} height={GOOGLE_WALLET_SV.height} />
        )}
      </Pressable>
      {busy && (
        <View style={{ marginTop: 10, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <ActivityIndicator size="small" color={T.inkMute} />
          <Text accessibilityLiveRegion="polite" style={{ fontFamily: FONT.medium, fontSize: 14, lineHeight: 20, color: T.inkSoft }}>Öppnar {walletName()} …</Text>
        </View>
      )}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={{ marginTop: 10, fontFamily: FONT.medium, fontSize: 14, lineHeight: 20, color: T.errorText, textAlign: "center" }}>
          {walletAddError(error)}
        </Text>
      )}
    </View>
  );
}
