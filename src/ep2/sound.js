export const renderSoundtrack = async () =>
  new AudioBuffer({
    length: 80 * 44100,
    numberOfChannels: 2,
    sampleRate: 44100,
  });
