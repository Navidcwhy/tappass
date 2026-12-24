import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator, Linking } from "react-native";
import { SvgXml } from "react-native-svg";
import * as Haptics from "expo-haptics";
import { T, FONT } from "../lib/theme";
import { addToWallet } from "../lib/supabase";
import { walletPlatform, walletName, walletAddError, walletOpenUrl } from "../lib/walletadd";
import { GOOGLE_WALLET_SV } from "../lib/walletbadge";
import { Icon } from "../lib/icons";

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
    const url = r.ok ? walletOpenUrl(r.url) : null;
    let err = !r.ok ? r.error : url ? null : "network";
    if (url) { try { await Linking.openURL(url); } catch { err = "open"; } }
    if (!alive.current) return;
    setBusy(false);
    if (err) { setError(err); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); return; }
    if (onOpened) onOpened();
  };

  return (
    <View style={{ alignItems: "center" }}>
      <Pressable onPress={add} disabled={busy} accessibilityRole="button" accessibilityLabel={apple ? "Fortsätt på tappass.se" : "Lägg till i Google Wallet"}
        accessibilityState={{ busy, disabled: busy }} style={({ pressed }) => ({ opacity: busy ? 0.45 : pressed ? 0.85 : 1 })}>
        {apple ? (
          // Apples märke får bara finnas på webben; i appar krävs PKAddPassButton (nytt butiksbygge)
          <View style={{ height: 52, paddingHorizontal: 28, borderRadius: 26, backgroundColor: T.primary, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: FONT.semibold, fontSize: 16, color: "#FFFFFF" }}>Fortsätt på tappass.se</Text>
            <Icon name="arrow" size={18} color="#FFFFFF" strokeWidth={2.4} />
          </View>
        ) : (
          <SvgXml xml={GOOGLE_WALLET_SV.xml} width={GOOGLE_WALLET_SV.width} height={GOOGLE_WALLET_SV.height} />
        )}
      </Pressable>
      {apple && !busy && !error && (
        <Text style={{ marginTop: 10, fontFamily: FONT.regular, fontSize: 14, lineHeight: 20, color: T.inkSoft, textAlign: "center" }}>
          Kortet öppnas i webbläsaren. Tryck på Lägg till i Apple Plånbok där.
        </Text>
      )}
      {busy && (
        <View style={{ marginTop: 10, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <ActivityIndicator size="small" color={T.inkMute} />
          <Text accessibilityLiveRegion="polite" style={{ fontFamily: FONT.medium, fontSize: 14, lineHeight: 20, color: T.inkSoft }}>Öppnar {apple ? "kortet" : walletName()} …</Text>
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
