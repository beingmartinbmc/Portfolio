import {calculateTotalExperience} from '../experience/experience.data';

export const HERO_METRICS = [
  { value: calculateTotalExperience(), label: 'Years of experience', icon: 'star' },
  { value: '50K+', label: 'Concurrent sessions', icon: 'gem' },
  { value: '2M+', label: 'Daily transactions', icon: 'coin' },
  { value: '65%', label: 'Support automated', icon: 'bot' }
];
