import {calculateTotalExperience, VOICE_METRICS} from '../experience/experience.data';

export const HERO_METRICS = [
  { value: calculateTotalExperience(), label: 'Years of experience', icon: 'star' },
  { value: VOICE_METRICS.concurrentSessions, label: 'Concurrent sessions', icon: 'gem' },
  { value: `-${VOICE_METRICS.detectionTimeReduction}`, label: 'Issue detection time', icon: 'timer' },
  { value: `-${VOICE_METRICS.investigationTimeReduction}`, label: 'Alert investigation time', icon: 'bot' }
];
