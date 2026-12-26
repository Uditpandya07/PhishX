// What counts as an email address. backend/app/services/phyloc/address.py has the same rules for the server.

const NOT_ONE = 'That is not an email address. One looks like name@company.com.';

export function checkSyntax(email) {
  const bad = (error) => ({ valid: false, error });
  const parts = String(email).split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1] || /\s/.test(email)) return bad(NOT_ONE);
  const [local, written] = parts;
  const domain = written.toLowerCase().replace(/\.$/, '');
  if (!/^[\p{L}\p{N}.!#$%&'*+/=?^_`{|}~-]+$/u.test(local)) return bad(NOT_ONE);
  if (local.length > 64) return bad('The part before the @ is too long. The limit is 64 characters.');
  if (domain.length > 253) return bad('The domain is too long. The limit is 253 characters.');
  if (/^\.|\.$|\.\./.test(local)) return bad('The part before the @ has a dot in the wrong place.');
  const labels = domain.split('.');
  const fits = (label) => label.length > 0 && label.length <= 63 && !/^-|-$/.test(label) && /^[\p{L}\p{N}-]+$/u.test(label);
  if (!labels.every(fits)) return bad(NOT_ONE);
  if (labels.length < 2) return bad('The domain needs an ending, such as .com.');
  if (!/^(xn--[a-z0-9-]+|\p{L}{2,})$/u.test(labels.at(-1))) return bad(NOT_ONE);
  return { valid: true, local, domain };
}

// Takes what was typed or pasted. Mail apps copy addresses as "Maria Lopez <maria@company.com>".
export function readAddress(text) {
  const written = String(text ?? '').trim();
  const inBrackets = written.match(/^[^<>]*<([^<>]+)>$/);
  return (inBrackets ? inBrackets[1] : written).trim().replace(/^mailto:/i, '');
}

/** Finds the addresses in a pasted list, a CSV file or running text, and counts what is not one. */
export function findAddresses(text) {
  const parts = String(text).split(/[\s,;"<>()[\]]+/).map((part) => part.replace(/^mailto:/i, '').replace(/^[.:'*-]+|[.:'!?*]+$/g, '')).filter(Boolean);
  const addresses = new Map();
  const invalid = [];
  let words = 0;
  let repeats = 0;
  for (const part of parts) {
    if (!part.includes('@')) words += 1;
    else if (!checkSyntax(part).valid) invalid.push(part);
    else if (addresses.has(part.toLowerCase())) repeats += 1;
    else addresses.set(part.toLowerCase(), part);
  }
  return { addresses: [...addresses.values()], invalid, words, repeats };
}
