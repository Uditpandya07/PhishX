import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { Beat1Hook } from './beats/Beat1Hook';
import { Beat2LiveProduct } from './beats/Beat2LiveProduct';
import { Beat3BentoProof } from './beats/Beat3BentoProof';
import { Beat4BeforeAfter } from './beats/Beat4BeforeAfter';
import { Beat5Ecosystem } from './beats/Beat5Ecosystem';
import { Beat6Lockup } from './beats/Beat6Lockup';

export const PhishXLaunch = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#020617' }}>
      <Audio src={staticFile('soundtrack.wav')} />

      {/* Beat 1: 0.0 - 4.0s (240 frames) */}
      <Sequence from={0} durationInFrames={240}>
        <Beat1Hook />
      </Sequence>

      {/* Beat 2: 4.0 - 9.5s (330 frames) */}
      <Sequence from={240} durationInFrames={330}>
        <Beat2LiveProduct />
      </Sequence>

      {/* Beat 3: 9.5 - 15.0s (330 frames) */}
      <Sequence from={570} durationInFrames={330}>
        <Beat3BentoProof />
      </Sequence>

      {/* Beat 4: 15.0 - 20.5s (330 frames) */}
      <Sequence from={900} durationInFrames={330}>
        <Beat4BeforeAfter />
      </Sequence>

      {/* Beat 5: 20.5 - 25.5s (300 frames) */}
      <Sequence from={1230} durationInFrames={300}>
        <Beat5Ecosystem />
      </Sequence>

      {/* Beat 6: 25.5 - 30.0s (270 frames) */}
      <Sequence from={1530} durationInFrames={270}>
        <Beat6Lockup />
      </Sequence>
    </AbsoluteFill>
  );
};
