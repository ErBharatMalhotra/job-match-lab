// Keep provider response bodies out of logs and public source status.
export async function readFeedJson(response) {
  const body = await response.text();
  try { return JSON.parse(body); }
  catch {
    if (/^\s*(?:<!doctype\s+html|<html|<head|<body)/i.test(body)) {
      throw new Error('Expected JSON but received HTML');
    }
    throw new Error('Invalid JSON response');
  }
}
