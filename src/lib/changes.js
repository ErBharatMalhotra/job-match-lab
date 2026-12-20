export function comparePosting(previous, current, detectedAt) {
  if (!previous) return null;
  const addedSkills = current.skills.filter(skill => !previous.skills.includes(skill));
  const removedSkills = previous.skills.filter(skill => !current.skills.includes(skill));
  const locationChanged = previous.location !== current.location;
  const descriptionChanged = previous.descriptionHash && current.descriptionHash
    ? previous.descriptionHash !== current.descriptionHash
    : Boolean(previous.description && current.description && previous.description !== current.description);
  const titleChanged = previous.title !== current.title;
  if (!addedSkills.length && !removedSkills.length && !locationChanged && !descriptionChanged && !titleChanged) return null;
  return {
    detectedAt, addedSkills, removedSkills, locationChanged, descriptionChanged, titleChanged,
    previousLocation: locationChanged ? previous.location : null,
    currentLocation: locationChanged ? current.location : null
  };
}
