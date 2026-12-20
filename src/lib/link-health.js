import { isIP } from 'node:net';

export function publicAddress(address) {
  const ip = String(address).toLowerCase().replace(/^\[|\]$/g, '');
  if (isIP(ip) === 4) {
    const [a, b] = ip.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19)));
  }
  if (isIP(ip) === 6) return !(/^(::|fc|fd|fe[89ab]|ff)/i.test(ip));
  return false;
}

export function linkResult(status) {
  if (status === 404 || status === 410) return 'missing';
  if (status >= 200 && status < 300) return 'reachable';
  return 'inconclusive';
}

export function allowedLink(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^\[|\]$/g, '');
    return url.protocol === 'https:' && !url.username && !url.password &&
      (!url.port || url.port === '443') && host !== 'localhost' &&
      !/\.(?:localhost|local|internal|test|invalid)$/i.test(host) &&
      (!isIP(host) || publicAddress(host));
  } catch { return false; }
}
