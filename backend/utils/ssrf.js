import dns from 'node:dns/promises';
import ipaddr from 'ipaddr.js';

export class SsrfError extends Error {}

// Sirf asli public IP allow. 127.x, 10.x, 192.168.x, 169.254.x (cloud metadata) sab band.
function isPublic(address) {
  try {
    return ipaddr.process(address).range() === 'unicast'; // process(): IPv4-mapped IPv6 ko IPv4 bana deta hai
  } catch {
    return false;
  }
}

// Har request (aur har redirect) se pehle chalao. DNS resolve karke IP check karta hai.
export async function assertPublicUrl(rawUrl) {
  const u = new URL(rawUrl);
  if (!['http:', 'https:'].includes(u.protocol)) throw new SsrfError('BAD_PROTOCOL');

  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (ipaddr.isValid(host)) {
    if (!isPublic(host)) throw new SsrfError('PRIVATE_IP');
    return;
  }

  let addrs;
  try {
    addrs = await dns.lookup(host, { all: true });
  } catch (e) {
    const err = new Error('DNS_FAIL');
    err.code = e.code; // ENOTFOUND = domain maujood hi nahi
    throw err;
  }
  if (!addrs.length || addrs.some((a) => !isPublic(a.address))) throw new SsrfError('PRIVATE_IP');
}