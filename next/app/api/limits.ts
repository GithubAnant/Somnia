// Single-process limits for the local server. No IP addresses or message text stored.
const usage = new Map<string, number>();
let windowStart = Date.now();
export function allowed(key: string, max: number) {
  if (Date.now() - windowStart >= 60000) {
    usage.clear();
    windowStart = Date.now();
  }
  const count = usage.get(key) ?? 0;
  if (count >= max) return false;
  usage.set(key, count + 1);
  return true;
}
export const limited = () => new Response(null, { status: 429, headers: {'Retry-After':'60'} });
