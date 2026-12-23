/**
 * Tab switch animation for the student and teacher tab bars: a short cross-fade between the two
 * sections' colours with a slight sideways move (only the fade with Reduce Motion).
 * An earlier "fade through" went blank halfway, which read as a freeze.
 */
import type { BottomTabNavigationOptions } from 'expo-router/js-tabs';
import { TRANSITION_MS } from './transitions';

type SceneInterpolator = NonNullable<BottomTabNavigationOptions['sceneStyleInterpolator']>;

const forFade: SceneInterpolator = ({ current }) => ({
  sceneStyle: { opacity: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }) },
});

/** The new page also comes a short way from the side its tab sits on, so the move has a direction. */
const forShift: SceneInterpolator = (props) => ({
  sceneStyle: {
    ...forFade(props).sceneStyle,
    transform: [{ translateX: props.current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-24, 0, 24] }) }],
  },
});

export function tabTransition(reduce: boolean): Pick<BottomTabNavigationOptions, 'animation' | 'sceneStyleInterpolator' | 'transitionSpec'> {
  return {
    animation: 'fade',
    sceneStyleInterpolator: reduce ? forFade : forShift,
    transitionSpec: { animation: 'timing', config: { duration: reduce ? TRANSITION_MS.reduced : TRANSITION_MS.tab } },
  };
}
