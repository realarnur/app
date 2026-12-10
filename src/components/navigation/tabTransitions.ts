/**
 * Tab switch animation for the student and teacher tab bars: the old tab fades out while drifting
 * a few points away, then the new one fades in from the side it sits on in the bar ("fade through").
 * With Reduce Motion it is a short plain cross-fade.
 */
import type { BottomTabNavigationOptions } from 'expo-router/js-tabs';
import { Easing } from 'react-native';
import { TRANSITION_MS } from './transitions';

type SceneInterpolator = NonNullable<BottomTabNavigationOptions['sceneStyleInterpolator']>;

const EASE = Easing.bezier(0.2, 0, 0, 1);

const forFadeThrough: SceneInterpolator = ({ current }) => ({
  sceneStyle: {
    opacity: current.progress.interpolate({ inputRange: [-1, -0.5, 0, 0.5, 1], outputRange: [0, 0, 1, 0, 0] }),
    transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-14, 0, 14] }) }],
  },
});

const forFade: SceneInterpolator = ({ current }) => ({
  sceneStyle: { opacity: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }) },
});

export function tabTransition(reduce: boolean): Pick<BottomTabNavigationOptions, 'animation' | 'sceneStyleInterpolator' | 'transitionSpec'> {
  return reduce
    ? { animation: 'fade', sceneStyleInterpolator: forFade, transitionSpec: { animation: 'timing', config: { duration: TRANSITION_MS.reduced } } }
    : {
        animation: 'shift',
        sceneStyleInterpolator: forFadeThrough,
        transitionSpec: { animation: 'timing', config: { duration: 280, easing: EASE } },
      };
}
