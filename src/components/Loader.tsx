import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { brand } from '../brands';
import { useTheme } from '../theme/theme';
import { T } from './ui';

const STITCHES = 6;
const MIN_MS = 1200;

/** Opening screen: the app icon, the shop name and a row of cross stitches that appear one by one.
 *  Shown over the app for a moment after the native splash, then fades away. */
export function Loader({ onDone }: { onDone: () => void }) {
  const { c } = useTheme();
  const t = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    const timer = setTimeout(() => {
      Animated.timing(fade, { toValue: 0, duration: 280, useNativeDriver: true }).start(() => onDone());
    }, MIN_MS);
    return () => { loop.stop(); clearTimeout(timer); };
  }, [t, fade, onDone]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.page, alignItems: 'center', justifyContent: 'center', gap: 18, opacity: fade }]}
      accessibilityRole="progressbar" accessibilityLabel={`Loading ${brand.name}`}>
      <Image source={require('../../assets/splash-icon.png')} style={{ width: 104, height: 104 }} />
      <T display size={30}>{brand.name}</T>
      <View style={{ flexDirection: 'row', gap: 8, height: 14, alignItems: 'center' }}>
        {Array.from({ length: STITCHES }, (_, i) => {
          const start = i / (STITCHES + 2);
          const opacity = reduce ? 1 : t.interpolate({ inputRange: [0, start, start + 0.08, 0.85, 1], outputRange: [0, 0, 1, 1, 0], extrapolate: 'clamp' });
          return (
            <Animated.View key={i} style={{ opacity }}>
              <Svg width={12} height={12} viewBox="0 0 10 10">
                <Path d="M1 1l8 8M9 1l-8 8" stroke={c.accent} strokeWidth={2} strokeLinecap="round" />
              </Svg>
            </Animated.View>
          );
        })}
      </View>
    </Animated.View>
  );
}
