import { optimizeObservedResilience } from '../lib/observed-resilience.js';

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: optimizeObservedResilience(
      data.jobs, data.profile, data.options, data.candidates, data.selected
    ) });
  } catch {
    self.postMessage({ error: 'The continuity search could not finish. Your current plan is unchanged.' });
  }
};
