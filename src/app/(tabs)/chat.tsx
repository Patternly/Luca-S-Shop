import { useFocusEffect } from 'expo-router';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brands';
import { Icon } from '../../components/Icon';
import { TAB_H } from '../../components/TabBar';
import { Btn, T } from '../../components/ui';
import { chatEmail, chatSettings, forgetChat, pollChat, savedChat, sendChat, startChat, type ChatMsg, type ChatRef, type ChatSettings } from '../../shopify/chat';
import { useTheme } from '../../theme/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Chat tab: the shop's Coach. Same conversation service as the Coach button on the website. */
export default function Chat() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<ChatSettings | null>(null);
  const [ref, setRef] = useState<ChatRef | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const [kb, setKb] = useState(false);
  const [email, setEmail] = useState('');
  const [emailSaved, setEmailSaved] = useState(false);
  const [now, setNow] = useState(Date.now());
  const last = useRef(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    chatSettings().then(setSettings).catch(() => setSettings(null));
    savedChat().then((r) => r && setRef(r));
    const a = Keyboard.addListener('keyboardWillShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardWillHide', () => setKb(false));
    const a2 = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b2 = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { a.remove(); b.remove(); a2.remove(); b2.remove(); };
  }, []);

  const poll = useCallback(async (r: ChatRef) => {
    try {
      const j = await pollChat(r, last.current);
      if (j.messages.length) {
        last.current = j.messages[j.messages.length - 1].id;
        setMsgs((m) => [...m, ...j.messages.filter((x) => !m.some((y) => y.id === x.id))]);
      }
      setErr(undefined);
    } catch (e) {
      if ((e as { status?: number }).status === 404) { await forgetChat(); setRef(null); setMsgs([]); last.current = 0; }
    }
  }, []);

  // Poll every 3 seconds while the Chat tab is open.
  useFocusEffect(useCallback(() => {
    if (!ref) return;
    poll(ref);
    const t = setInterval(() => { poll(ref); setNow(Date.now()); }, 3000);
    return () => clearInterval(t);
  }, [ref, poll]));

  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60); }, [msgs.length]);

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true); setErr(undefined);
    try {
      const r = ref ?? await startChat();
      if (!ref) setRef(r);
      const m = await sendChat(r, t);
      last.current = Math.max(last.current, m.id);
      setMsgs((x) => [...x, m]);
      setText('');
    } catch (e) {
      setErr(String((e as Error).message || e));
    } finally { setBusy(false); }
  };

  const saveEmail = async () => {
    if (!ref || !EMAIL_RE.test(email.trim())) return;
    try { await chatEmail(ref, email.trim()); setEmailSaved(true); } catch (e) { setErr(String((e as Error).message || e)); }
  };

  const title = settings?.title || `${brand.name} Coach`;
  const greeting = settings?.greeting || 'Hi! Ask us anything about our products, delivery or your order.';
  const lastMsg = msgs[msgs.length - 1];
  const waiting = lastMsg?.who === 'you';
  const waitedLong = waiting && now - Date.parse(lastMsg.at) > 60000;
  const bottomSpace = kb ? 10 : insets.bottom + TAB_H + 10;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1, borderColor: c.line }}>
        <T display size={32} style={{ lineHeight: 34 }}>{title}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.green }} />
          <T size={13.5} color={c.soft}>We usually answer within a minute</T>
        </View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 20, gap: 10 }} keyboardShouldPersistTaps="handled">
        <Bubble mine={false} text={greeting} />
        {msgs.map((m) => <Bubble key={m.id} mine={m.who === 'you'} text={m.text} author={m.who === 'us' ? m.author : null} />)}
        {waiting && <T size={13} color={c.soft} style={{ marginLeft: 4 }}>Typing…</T>}
        {waitedLong && settings?.ask_email !== false && !emailSaved && (
          <View style={{ backgroundColor: c.cream, borderRadius: 18, padding: 16, gap: 12 }}>
            <T bold size={15} style={{ lineHeight: 20 }}>Leave your email and we'll answer there too, in case you close the app.</T>
            <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={c.soft} keyboardType="email-address" autoCapitalize="none" accessibilityLabel="Your email"
              style={{ height: 46, borderRadius: 99, borderWidth: 1, borderColor: c.line2, backgroundColor: c.card, paddingHorizontal: 16, color: c.ink, fontFamily: brand.fonts.body, fontSize: 16 }} />
            <Btn label="Save email" kind="ink" onPress={saveEmail} disabled={!EMAIL_RE.test(email.trim())} />
          </View>
        )}
        {emailSaved && <T bold soft size={13}>Thanks, we'll email you if you're not here.</T>}
        {err && <T bold color={c.sale} size={14}>{err}</T>}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 20, paddingTop: 10, paddingBottom: bottomSpace, borderTopWidth: 1, borderColor: c.line }}>
        <TextInput value={text} onChangeText={setText} placeholder="Write a message" placeholderTextColor={c.soft} multiline accessibilityLabel="Message"
          style={{ flex: 1, minHeight: 46, maxHeight: 120, borderRadius: 23, borderWidth: 1, borderColor: c.line2, backgroundColor: c.card, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10, color: c.ink, fontFamily: brand.fonts.body, fontSize: 16 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send} disabled={!text.trim() || busy}
          style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', opacity: !text.trim() || busy ? 0.35 : 1 }}>
          <Icon name="send" size={19} color={c.accentInk} stroke={1.9} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Bubble({ mine, text, author }: { mine: boolean; text: string; author?: string | null }) {
  const { c } = useTheme();
  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', gap: 3 }}>
      {author ? <T caps soft size={10} style={{ marginLeft: 4, marginBottom: 2 }}>{author}</T> : null}
      <View style={{ backgroundColor: mine ? c.ink : c.cream, borderRadius: 18, borderBottomRightRadius: mine ? 5 : 18, borderBottomLeftRadius: mine ? 18 : 5, paddingHorizontal: 15, paddingVertical: 11 }}>
        <T size={15.5} color={mine ? c.page : c.ink} style={{ lineHeight: 21 }}>{text}</T>
      </View>
    </View>
  );
}
