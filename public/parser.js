(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NaapParser = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * Canonical term aliases ordered from longest/most-specific phrases to shortest
   * so multi-word terms like "aage gala" or "salwar lambai" match before "gala" or "lambai".
   */
  const TERM_ALIASES = [
    { key: 'kameezLength', phrases: ['kameez lambai', 'kameez length', 'kameez ki lambai', 'top length', 'kurti length'] },
    { key: 'salwarLength', phrases: ['salwar lambai', 'salwar length', 'salwar ki lambai', 'bottom length', 'pant length', 'pajama length'] },
    { key: 'frontNeck', phrases: ['aage gala', 'aage ka gala', 'front neck', 'deep front'] },
    { key: 'backNeck', phrases: ['peeche gala', 'peeche ka gala', 'piche gala', 'piche ka gala', 'back neck', 'deep back'] },
    { key: 'armhole', phrases: ['arm hole', 'armhole', 'mudda', 'muda', 'bagal'] },
    { key: 'apex', phrases: ['dot point', 'apex', 'tucks', 'dot'] },
    { key: 'chest', phrases: ['chhati', 'chhaati', 'seena', 'sina', 'chest', 'bust'] },
    { key: 'waist', phrases: ['kamar', 'waist'] },
    { key: 'sleeve', phrases: ['aasteen', 'asteen', 'baaju', 'baju', 'sleeves', 'sleeve'] },
    { key: 'shoulder', phrases: ['kandha', 'kandhe', 'teera', 'tira', 'shoulder'] },
    { key: 'length', phrases: ['lambaai', 'lambai', 'length'] },
    { key: 'neck', phrases: ['gala', 'neck'] },
    { key: 'hip', phrases: ['hips', 'hip', 'seat'] },
    { key: 'mohri', phrases: ['mohri', 'mori', 'poncha', 'pancha', 'bottom'] },
    { key: 'slit', phrases: ['side slit', 'slit', 'chak', 'chaak'] }
  ];

  const NUMBER_WORDS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
    sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
    thirty: 30, forty: 40, fifty: 50, sixty: 60,
    ek: 1, do: 2, teen: 3, char: 4, chaar: 4, panch: 5, paanch: 5,
    chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10,
    gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15,
    solah: 16, satrah: 17, atharah: 18, unnis: 19, bees: 20,
    chhabbis: 26, chhatis: 36, chhattis: 36, chalis: 40, pachas: 50
  };

  const FRACTION_MODIFIERS = {
    saade: 0.5,
    sadhe: 0.5,
    sade: 0.5,
    sawa: 0.25,
    savva: 0.25,
    paune: -0.25,
    pauna: -0.25
  };

  const STANDALONE_FRACTIONS = {
    dedh: 1.5,
    derh: 1.5,
    dhai: 2.5,
    adhaai: 2.5,
    aadha: 0.5,
    half: 0.5
  };

  const CONTROL_PATTERNS = [
    { action: 'PAUSE', patterns: [/\bhold on\b/i, /\bruko\b/i, /\bwait\b/i, /\bpause\b/i] },
    { action: 'RESUME', patterns: [/\bresume\b/i, /\bchalu karo\b/i, /\bcontinue\b/i, /\bunpause\b/i] },
    { action: 'CONFIRM_YES', patterns: [/^\s*(yes|yeah|yep|haan|ha|ji|correct|sahi|ok|okay)\s*$/i] },
    { action: 'CONFIRM_NO', patterns: [/^\s*(no|nope|nahi|nahin|galat|cancel)\s*$/i] },
    { action: 'CLEAR', patterns: [/\bclear all\b/i, /\breset all\b/i, /\bsaaf karo\b/i] }
  ];

  /**
   * Normalizes speech transcript for easier token matching.
   */
  function normalizeTranscript(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/[,;|]+/g, ' ')
      .replace(/\b(inches|inch|in)\b/g, ' ')
      .replace(/\bpoint\b/g, '.')
      .replace(/\s*\.\s*/g, '.')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Converts a spoken number token (digits or English/Hindi word) into a float.
   */
  function parseNumberToken(token) {
    if (!token) return null;
    const cleaned = token.replace(/[^0-9.]/g, '');
    if (cleaned && /^\d+(\.\d+)?$/.test(cleaned)) {
      const val = parseFloat(cleaned);
      return Number.isFinite(val) ? val : null;
    }
    if (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, token)) {
      return NUMBER_WORDS[token];
    }
    return null;
  }

  /**
   * Parses an Indian fraction + number expression starting at token index `idx`.
   * Returns { value, consumed, rawText } or null if no number is found.
   */
  function parseIndianNumberAt(tokens, idx) {
    if (idx >= tokens.length) return null;
    const first = tokens[idx];

    if (Object.prototype.hasOwnProperty.call(STANDALONE_FRACTIONS, first)) {
      return {
        value: STANDALONE_FRACTIONS[first],
        consumed: 1,
        rawText: first
      };
    }

    if (Object.prototype.hasOwnProperty.call(FRACTION_MODIFIERS, first)) {
      const mod = FRACTION_MODIFIERS[first];
      const nextNum = parseNumberToken(tokens[idx + 1]);
      if (nextNum !== null) {
        return {
          value: roundQuarter(nextNum + mod),
          consumed: 2,
          rawText: `${first} ${tokens[idx + 1]}`
        };
      }
    }

    const base = parseNumberToken(first);
    if (base !== null) {
      // Check for trailing "and a half" / "half" (e.g., "36 half")
      if (tokens[idx + 1] === 'and' && tokens[idx + 2] === 'a' && tokens[idx + 3] === 'half') {
        return { value: base + 0.5, consumed: 4, rawText: `${first} and a half` };
      }
      if (tokens[idx + 1] === 'half') {
        return { value: base + 0.5, consumed: 2, rawText: `${first} half` };
      }
      return { value: base, consumed: 1, rawText: first };
    }

    return null;
  }

  function roundQuarter(num) {
    return Math.round(num * 100) / 100;
  }

  /**
   * Formats a numeric inch value nicely (e.g., 36.5 -> "36.5\"", 36 -> "36\"").
   */
  function formatInches(val) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '';
    const rounded = Math.round(Number(val) * 100) / 100;
    return `${rounded}"`;
  }

  /**
   * Resolves a canonical field key to the active garment template's field definition.
   */
  function resolveFieldForTemplate(canonicalKey, template) {
    if (!template || !Array.isArray(template.fields)) return null;
    const direct = template.fields.find((f) => f.key === canonicalKey);
    if (direct) return direct;

    // Context-aware fallbacks across Blouse / Kurta / Salwar Suit
    if (canonicalKey === 'length') {
      return template.fields.find((f) => f.key === 'kameezLength') || null;
    }
    if (canonicalKey === 'neck') {
      return template.fields.find((f) => f.key === 'frontNeck') || null;
    }
    if (canonicalKey === 'frontNeck' || canonicalKey === 'backNeck') {
      return template.fields.find((f) => f.key === 'neck') || null;
    }
    return null;
  }

  /**
   * Suggests a plausible in-range value when a speaker says an out-of-range number
   * (e.g. "Chest 360" -> 36, "Chest 365" -> 36.5, "Shoulder 145" -> 14.5).
   */
  function suggestFix(value, min, max) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;

    const candidates = [
      value / 10,
      Math.floor(value / 10),
      value / 100,
      value * 10
    ];

    for (const candidate of candidates) {
      const clean = Math.round(candidate * 100) / 100;
      if (clean >= min && clean <= max) {
        return clean;
      }
    }

    // Fallback: clamp to nearest boundary if close
    return null;
  }

  /**
   * Detects control commands ("Hold on", "Resume", "Yes", "No", "Clear").
   */
  function detectControl(transcript) {
    const normalized = normalizeTranscript(transcript);
    for (const rule of CONTROL_PATTERNS) {
      for (const regex of rule.patterns) {
        if (regex.test(normalized)) {
          return { action: rule.action, transcript: normalized };
        }
      }
    }
    return null;
  }

  /**
   * Matches a term phrase starting at token index `idx`.
   * Returns { key, phrase, consumed } or null.
   */
  function matchTermAt(tokens, idx) {
    for (const entry of TERM_ALIASES) {
      for (const phrase of entry.phrases) {
        const parts = phrase.split(' ');
        if (idx + parts.length <= tokens.length) {
          let matched = true;
          for (let j = 0; j < parts.length; j++) {
            if (tokens[idx + j] !== parts[j]) {
              matched = false;
              break;
            }
          }
          if (matched) {
            return { key: entry.key, phrase, consumed: parts.length };
          }
        }
      }
    }
    return null;
  }

  /**
   * Parses a Hinglish voice/text utterance against the active garment template.
   * Returns:
   * {
   *   normalized: string,
   *   control: { action: string } | null,
   *   measurements: Array<{
   *     fieldKey, label, value, rawText, inRange, min, max, suggestedFix
   *   }>,
   *   unmatchedTerms: string[]
   * }
   */
  function parseUtterance(rawTranscript, template) {
    const normalized = normalizeTranscript(rawTranscript);
    const control = detectControl(rawTranscript);

    if (!normalized) {
      return { normalized: '', control: null, measurements: [], unmatchedTerms: [] };
    }

    const tokens = normalized.split(' ').filter(Boolean);
    const measurements = [];
    const unmatchedTerms = [];

    let i = 0;
    while (i < tokens.length) {
      const termMatch = matchTermAt(tokens, i);
      if (!termMatch) {
        i += 1;
        continue;
      }

      const fieldDef = resolveFieldForTemplate(termMatch.key, template);
      let cursor = i + termMatch.consumed;

      // Skip filler words like "is", "hai", "ka", "ki", "ko", "at"
      while (cursor < tokens.length && ['is', 'hai', 'ka', 'ki', 'ko', 'at', 'of'].includes(tokens[cursor])) {
        cursor += 1;
      }

      const numMatch = parseIndianNumberAt(tokens, cursor);
      if (!numMatch) {
        unmatchedTerms.push(termMatch.phrase);
        i += termMatch.consumed;
        continue;
      }

      if (fieldDef) {
        const inRange = numMatch.value >= fieldDef.min && numMatch.value <= fieldDef.max;
        const suggestedFix = inRange ? null : suggestFix(numMatch.value, fieldDef.min, fieldDef.max);
        measurements.push({
          fieldKey: fieldDef.key,
          label: fieldDef.label,
          hindi: fieldDef.hindi,
          value: numMatch.value,
          rawText: `${termMatch.phrase} ${numMatch.rawText}`,
          inRange,
          min: fieldDef.min,
          max: fieldDef.max,
          suggestedFix
        });
      } else {
        unmatchedTerms.push(termMatch.phrase);
      }

      i = cursor + numMatch.consumed;
    }

    return {
      normalized,
      control,
      measurements,
      unmatchedTerms
    };
  }

  return {
    TERM_ALIASES,
    FRACTION_MODIFIERS,
    STANDALONE_FRACTIONS,
    normalizeTranscript,
    parseNumberToken,
    parseIndianNumberAt,
    suggestFix,
    detectControl,
    parseUtterance,
    formatInches
  };
});
