import { MarioAudio, setMarioAudioContext } from './mario-audio';

describe('MarioAudio', () => {
  let start: jasmine.Spy;

  beforeEach(() => {
    start = jasmine.createSpy('start');

    const makeOsc = () => ({
      type: 'square',
      frequency: { value: 0 },
      connect: (node: any) => node,
      start,
      stop: () => undefined,
    });

    const makeGain = () => ({
      gain: {
        setValueAtTime: () => undefined,
        exponentialRampToValueAtTime: () => undefined,
      },
      connect: (node: any) => node,
    });

    setMarioAudioContext({
      currentTime: 0,
      destination: {},
      createOscillator: makeOsc,
      createGain: makeGain,
    } as unknown as AudioContext);
  });

  afterEach(() => {
    setMarioAudioContext(null);
  });

  const sounds: (keyof typeof MarioAudio)[] = [
    'jump', 'coin', 'stomp', 'powerUp', 'hit', 'die', 'win',
    'questionBlock', 'brickBreak', 'brickBump', 'fireball', 'fireHit',
  ];

  sounds.forEach((sound) => {
    it(`${sound}() uses the shared audio context`, () => {
      MarioAudio[sound]();
      expect(start).toHaveBeenCalled();
    });
  });

  it('does not schedule any tones after muting', () => {
    setMarioAudioContext(null);
    MarioAudio.coin();
    MarioAudio.brickBump();
    expect(start).not.toHaveBeenCalled();
  });
});
