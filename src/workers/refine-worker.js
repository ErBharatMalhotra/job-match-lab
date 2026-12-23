import { refineDecision } from '../lib/decision.js';

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: refineDecision(data.jobs, data.profile, data.options) });
  } catch {
    self.postMessage({ error: 'The broader search could not finish. Your original plan is unchanged.' });
  }
};
