import {Composition, registerRoot} from 'remotion';
import sample from '../../data/sample.json';
import {LyricComparison} from './LyricComparison';

const fps = 30;
registerRoot(() => <Composition
  id="LyricComparison"
  component={LyricComparison}
  width={1080} height={1920} fps={fps}
  defaultProps={sample}
  calculateMetadata={({props}) => ({durationInFrames: Math.round((props.x.seconds + props.y.seconds) * fps)})}
/>);
