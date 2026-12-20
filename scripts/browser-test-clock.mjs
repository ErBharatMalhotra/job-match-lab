export async function setReferenceTime(page) {
  if (!process.env.TEST_REFERENCE_TIME) return;
  const date = new Date(process.env.TEST_REFERENCE_TIME);
  if (Number.isNaN(date.getTime())) throw new Error('Invalid TEST_REFERENCE_TIME');
  await page.clock.setFixedTime(date);
}
