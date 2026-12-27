import { Composition } from 'remotion';
import { PhishXLaunch } from './PhishXLaunch';

export const RemotionRoot = () => {
  return (
    <Composition
      id="PhishXLaunch"
      component={PhishXLaunch}
      durationInFrames={1800}
      fps={60}
      width={1920}
      height={1080}
    />
  );
};
