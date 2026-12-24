import React, { useEffect, useRef, useState } from "react";
import { View, Text, Modal, Pressable, Animated, Easing, ScrollView, Dimensions, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { T, FONT } from "../lib/theme";
import { Icon } from "../lib/icons";
import Shape from "./Shape";
import { claimWalletMove } from "../lib/supabase";
import { moveCards, moveRowText, moveDoneText, moveErrorText, canRetryMove } from "../lib/walletmove";

// Flytta stämplarna från Google/Apple Wallet till appen (v22).
//   code    — engångskoden ur tappass://flytta/<kod> (null = stängd)
//   onMoved — korten är flyttade: hämta dem igen
//   onClose
// Kunden bekräftar alltid själv, så att en länk från någon annan inte kan koppla in en
// främmande webbläsare till kundens kort.
export default function MoveSheet({ code, onMoved, onClose }) {
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(0)).current;
  const seq = useRef(0);
  const lost = useRef(false);   // svaret på en bekräftad flytt kom aldrig fram
  const [phase, setPhase] = useState("loading");   // loading | confirm | moving | done | error
  const [cards, setCards] = useState([]);
  const [moved, setMoved] = useState(0);
  const [error, setError] = useState(null);
  const [failed, setFailed] = useState("preview");   // steget som ska göras om vid "Försök igen"

  const preview = async () => {
    const id = ++seq.current;
    setPhase("loading"); setError(null);
    const r = await claimWalletMove(code, false);
    if (id !== seq.current) return;
    if (!r.ok) { setError(r.error); setFailed("preview"); setPhase("error"); return; }
    setCards(moveCards(r.cards));
    setPhase("confirm");
  };
  const move = async () => {
    const id = ++seq.current;
    setPhase("moving"); setError(null);
    let r = await claimWalletMove(code, true);
    // Koden är förbrukad efter ett tappat svar: då gjordes flytten redan förra gången
    if (!r.ok && r.error === "expired" && lost.current) r = { ok: true, moved_stamps: cards.reduce((n, c) => n + c.stamps, 0) };
    if (!r.ok && canRetryMove(r.error)) lost.current = true;
    if (r.ok && onMoved) onMoved();   // även om arket hunnit stängas
    if (id !== seq.current) return;
    if (!r.ok) {
      setError(r.error); setFailed("move"); setPhase("error");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setMoved(r.moved_stamps || 0);
    setPhase("done");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  useEffect(() => {
    if (!code) { seq.current++; return; }
    setCards([]); setMoved(0); lost.current = false;
    rise.setValue(0);
    Animated.timing(rise, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    preview();
  }, [code]);

  if (!code) return null;

  const busy = phase === "moving";
  const close = busy ? undefined : onClose;   // aldrig mitt i flytten
  const title = phase === "done" ? "Klart!" : phase === "error" ? "Det gick inte att flytta" : "Flytta dina stämplar hit";
  const main = phase === "done" ? { text: "Visa mina kort", onPress: onClose }
    : phase === "error" ? (canRetryMove(error) ? { text: "Försök igen", onPress: failed === "move" ? move : preview } : null)
    : { text: busy ? "Flyttar …" : "Flytta till appen", onPress: phase === "confirm" ? move : undefined };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={close || (() => {})}>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable accessibilityLabel="Stäng" onPress={close} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: T.scrim }} />
        <Animated.View style={{
          maxHeight: Dimensions.get("window").height * 0.92,
          backgroundColor: T.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28,
          transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }],
        }}>
          <View style={{ alignItems: "center", paddingTop: 10 }}>
            <View style={{ width: 32, height: 4, borderRadius: 2, backgroundColor: T.outline }} />
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 + insets.bottom }}>
            <View style={{ alignItems: "center" }}>
              <Shape kind="cookie9" size={84} color={phase === "error" ? T.errorContainer : phase === "done" ? T.primary : T.primaryContainer}>
                <Icon name={phase === "error" ? "alert" : phase === "done" ? "check" : "card"} size={34} strokeWidth={phase === "done" ? 3 : 2}
                  color={phase === "error" ? T.onErrorContainer : phase === "done" ? "#FFFFFF" : T.onPrimaryContainer} />
              </Shape>
            </View>
            <Text accessibilityRole="header" style={{ marginTop: 14, fontFamily: FONT.title, fontSize: 26, lineHeight: 32, color: T.ink, textAlign: "center" }}>{title}</Text>
            <Text accessibilityLiveRegion="polite" style={{ marginTop: 8, fontFamily: FONT.regular, fontSize: 16, lineHeight: 23, color: T.inkSoft, textAlign: "center" }}>
              {phase === "error" ? moveErrorText(error)
                : phase === "done" ? moveDoneText(moved, cards) + " Kortet i Wallet uppdateras som förut."
                : "Sedan visar appen och kortet i Google eller Apple Wallet samma stämplar."}
            </Text>

            {phase === "loading" && <ActivityIndicator style={{ marginVertical: 28 }} color={T.inkMute} />}
            {(phase === "confirm" || busy || phase === "done") && cards.length > 0 && (
              <View style={{ marginTop: 18, borderRadius: 24, backgroundColor: T.surface, borderWidth: 1, borderColor: T.hairline, paddingHorizontal: 16 }}>
                {cards.map((c, i) => (
                  <View key={c.slug || i} accessible style={{ minHeight: 60, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: T.hairline, justifyContent: "center" }}>
                    <Text style={{ fontFamily: FONT.semibold, fontSize: 16, lineHeight: 22, color: T.ink }}>{c.name}</Text>
                    <Text style={{ fontFamily: FONT.regular, fontSize: 14, lineHeight: 20, color: T.inkSoft }}>{moveRowText(c)}</Text>
                  </View>
                ))}
              </View>
            )}
            {phase === "confirm" && (
              <Text style={{ marginTop: 12, fontFamily: FONT.regular, fontSize: 13, lineHeight: 19, color: T.inkSoft, textAlign: "center" }}>
                Flytta bara stämplar du själv har samlat. Har du redan stämplar i appen läggs de ihop.
              </Text>
            )}

            {!!main && (
              <Pressable onPress={main.onPress} accessibilityRole="button" accessibilityState={{ disabled: !main.onPress, busy }}
                style={({ pressed }) => ({ marginTop: 20, height: 56, borderRadius: 28, backgroundColor: T.primary, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 10, opacity: !main.onPress && !busy ? 0.5 : pressed ? 0.88 : 1 })}>
                {busy && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={{ fontFamily: FONT.semibold, fontSize: 17, color: "#FFFFFF" }}>{main.text}</Text>
              </Pressable>
            )}
            {phase !== "done" && !busy && (
              <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 10, height: 52, borderRadius: 26, backgroundColor: T.container, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.88 : 1 })}>
                <Text style={{ fontFamily: FONT.semibold, fontSize: 16, color: T.ink }}>{phase === "error" ? "Stäng" : "Inte nu"}</Text>
              </Pressable>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
