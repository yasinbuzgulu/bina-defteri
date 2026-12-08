/**
 * Testte react-native-reanimated: yerel worklets katmanı jest'te yüklenmediği için uygulamanın
 * kullandığı API açıkça taklit edilir. Yeni bir reanimated API'si kullanılırsa buraya eklenmeli
 * (eklenmezse ilgili test "... is not a function" ile hemen kırılır).
 */
import { View } from 'react-native';

const layoutBuilder: Record<string, unknown> = new Proxy(
  {},
  { get: (_t, key) => (key === 'then' ? undefined : () => layoutBuilder) },
);

const Animated = { View };

export default Animated;
export const FadeIn = layoutBuilder;
export const FadeOut = layoutBuilder;
export const FadeInUp = layoutBuilder;
export const FadeOutUp = layoutBuilder;
export const FadeInDown = layoutBuilder;
export const FadeOutDown = layoutBuilder;
export const LinearTransition = layoutBuilder;
export const useSharedValue = <T>(v: T) => ({ value: v });
export const useAnimatedStyle = (fn: () => object) => fn();
export const useReducedMotion = () => true;
export const withTiming = <T>(v: T) => v;
export const withRepeat = <T>(v: T) => v;
export const withSpring = <T>(v: T) => v;
export const cancelAnimation = () => undefined;
export const Easing = { inOut: () => () => 0, out: () => () => 0, ease: () => 0, linear: () => 0 };
