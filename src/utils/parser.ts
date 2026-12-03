import type { ParseWarning, TrialEntry, TrialParseResult, TrialRole } from '../types';

function normalizeRole(token: string): TrialRole | null {
  const cleaned = token.trim().toLowerCase();
  if (cleaned === 'w' || cleaned === 'winner' || cleaned === 'win' || cleaned === 'top') {
    return 'W';
  }
  if (
    cleaned === 'p' ||
    cleaned === 'participant' ||
    cleaned === 'participation' ||
    cleaned === 'part'
  ) {
    return 'P';
  }
  return null;
}

/**
 * Parses Product Trials participant input flexibly:
 * 1) One per line:
 *    Kumar, W
 *    Suresh, P
 * 2) Single-line / multi-pair comma-separated:
 *    Kumar, W, Suresh, P, Ananya, W
 * 3) CSV lines (auto-skips header like "Name, Role" or "Name, Type")
 * 4) Semicolon or newline separated pairs
 */
export function parseTrialEntries(input: string): TrialParseResult {
  const entries: TrialEntry[] = [];
  const warnings: ParseWarning[] = [];

  if (!input.trim()) {
    return { entries, warnings };
  }

  const lines = input.split(/\r?\n/);

  lines.forEach((rawLine, lineIdx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    // Split by semicolon first in case user wrote "Kumar, W; Suresh, P"
    const segments = trimmed.split(';').map((s) => s.trim()).filter(Boolean);

    for (const segment of segments) {
      const tokens = segment
        .split(',')
        .map((t) => t.trim().replace(/^["']|["']$/g, ''))
        .filter((t) => t.length > 0);

      if (tokens.length === 0) continue;

      // Skip common CSV headers
      if (
        lineIdx === 0 &&
        tokens.length === 2 &&
        /^name$/i.test(tokens[0]) &&
        /^(role|type|category|certificate|status|w\/p)$/i.test(tokens[1])
      ) {
        continue;
      }

      // Case 1: Exactly two tokens -> "Name, W" or "Name, P"
      if (tokens.length === 2) {
        const role = normalizeRole(tokens[1]);
        if (role) {
          entries.push({
            id: `trial-${entries.length}-${tokens[0]}-${role}`,
            name: tokens[0],
            role,
            rawLine: segment,
          });
        } else {
          // Check reversed order just in case ("W, Kumar")
          const reversedRole = normalizeRole(tokens[0]);
          if (reversedRole) {
            entries.push({
              id: `trial-${entries.length}-${tokens[1]}-${reversedRole}`,
              name: tokens[1],
              role: reversedRole,
              rawLine: segment,
            });
          } else {
            warnings.push({
              lineNumber: lineIdx + 1,
              raw: segment,
              reason: `Expected ", W" (Winner) or ", P" (Participant) after "${tokens[0]}"`,
            });
          }
        }
        continue;
      }

      // Case 2: Even number of tokens > 2 -> e.g. "Kumar, W, Suresh, P"
      if (tokens.length > 2 && tokens.length % 2 === 0) {
        let allValidPairs = true;
        const candidatePairs: { name: string; role: TrialRole }[] = [];
        for (let i = 0; i < tokens.length; i += 2) {
          const role = normalizeRole(tokens[i + 1]);
          if (!role) {
            allValidPairs = false;
            break;
          }
          candidatePairs.push({ name: tokens[i], role });
        }
        if (allValidPairs) {
          candidatePairs.forEach((pair) => {
            entries.push({
              id: `trial-${entries.length}-${pair.name}-${pair.role}`,
              name: pair.name,
              role: pair.role,
              rawLine: `${pair.name}, ${pair.role}`,
            });
          });
          continue;
        }
      }

      // Case 3: More than 2 tokens where only the LAST token is a role (e.g. name with comma)
      if (tokens.length > 2) {
        const lastRole = normalizeRole(tokens[tokens.length - 1]);
        if (lastRole) {
          const joinedName = tokens.slice(0, -1).join(', ');
          entries.push({
            id: `trial-${entries.length}-${joinedName}-${lastRole}`,
            name: joinedName,
            role: lastRole,
            rawLine: segment,
          });
          continue;
        }
      }

      // Fallback: unrecognized format
      warnings.push({
        lineNumber: lineIdx + 1,
        raw: segment,
        reason: 'Missing certificate type — add ", W" for Winner or ", P" for Participant',
      });
    }
  });

  return { entries, warnings };
}

/**
 * Parses participant names for Product Understanding:
 * Supports one per line, comma-separated, or mixed.
 */
export function parseUnderstandingNames(input: string): string[] {
  if (!input.trim()) return [];
  const rawNames = input
    .split(/[\r\n,]+/)
    .map((s) => s.trim().replace(/^["']|["']$/g, ''))
    .filter((s) => s.length > 0);

  // Skip single CSV header "Name" or "Participant Name"
  if (rawNames.length > 1 && /^(participant\s+)?name$/i.test(rawNames[0])) {
    return rawNames.slice(1);
  }
  return rawNames;
}

/**
 * Sanitizes a participant name into a safe cross-platform filename segment.
 */
export function sanitizeFileName(name: string): string {
  return name
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 80) || 'Certificate';
}

export function formatTodayLabel(): string {
  const now = new Date();
  return now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}
