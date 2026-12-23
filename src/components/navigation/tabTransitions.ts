/**
 * Tab switch animation for the student and teacher tab bars: a short plain cross-fade, the same
 * with Reduce Motion. The pages share one background, so nothing dips or blinks; the movement is
 * left to the capsule in the bar. (An earlier "fade through" went blank halfway, which read as a freeze.)
 */
import type { BottomTabNavigationOptions } from 'expo-router/js-tabs';
import { TRANSITION_MS } from './transitions';

type SceneInterpolator = NonNullable<BottomTabNavigationOptions['sceneStyleInterpolator']>;

const forFade: SceneInterpolator = ({ current }) => ({
  sceneStyle: { opacity: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }) },
});

export function tabTransition(reduce: boolean): Pick<BottomTabNavigationOptions, 'animation' | 'sceneStyleInterpolator' | 'transitionSpec'> {
  return {
    animation: 'fade',
    sceneStyleInterpolator: forFade,
    transitionSpec: { animation: 'timing', config: { duration: reduce ? TRANSITION_MS.reduced : TRANSITION_MS.tab } },
  };
}
