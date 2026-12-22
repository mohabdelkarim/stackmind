/**
 * "Newer" means published later. Version numbers are not comparable across
 * the MCP packages: several moved from calendar (2026.8.31) to semver (2.5.0).
 */
export function isNewer(candidate, current, time = {}) {
  if (!candidate || candidate === current || candidate.includes('-')) return false;
  if (!time[candidate] || !time[current]) return false;
  return Date.parse(time[candidate]) > Date.parse(time[current]);
}
