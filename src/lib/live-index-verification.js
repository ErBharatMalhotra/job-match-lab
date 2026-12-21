import { createHash } from 'node:crypto';
export const canonicalHash = text => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');

export function findAppScript(html) {
  return html.match(/<script\b[^>]*\bsrc=["'](\/assets\/[^"']+\.js)["']/i)?.[1] || null;
}
export function findIndexAsset(script) {
  return script.match(/\/assets\/jobs-[\w-]+\.json/)?.[0] || null;
}
