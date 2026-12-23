const providers = new Set(['greenhouse', 'lever', 'ashby', 'smartrecruiters']);

// An enabled board needs a recorded review of the intended reuse.
export function enabledBoards(config) {
  if (!Array.isArray(config?.boards)) throw new Error('Invalid company board registry');
  const seen = new Set();
  for (const board of config.boards) {
    if (!providers.has(board.provider) || !/^[a-z0-9_-]+$/i.test(board.slug || '') || !board.company || typeof board.enabled !== 'boolean')
      throw new Error('Invalid company board entry');
    const key = (board.provider + ':' + board.slug).toLowerCase();
    if (seen.has(key)) throw new Error('Duplicate company board: ' + key);
    seen.add(key);
    if (board.enabled) {
      const review = board.reuseReview;
      if (!review || !/^https:\/\//.test(review.evidenceUrl || '') ||
          !/^\d{4}-\d{2}-\d{2}$/.test(review.checkedOn || '') ||
          !Number.isFinite(Date.parse(review.checkedOn)) || !review.scope?.trim())
        throw new Error('Enabled board requires a documented reuse review: ' + key);
    }
  }
  return config.boards.filter(board => board.enabled);
}
