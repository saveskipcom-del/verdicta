import { sanitizeText } from '@/lib/security';

export type SiteSafetyRisk =
  | 'adult_explicit'
  | 'illegal_drugs'
  | 'piracy_malware_fraud'
  | 'weapons_extremism_harm'
  | 'unlicensed_gambling_scam'
  | 'url_obfuscation';

export interface SiteSafetyResult {
  safe: boolean;
  riskCategory?: SiteSafetyRisk;
  reason?: string;
  matchedSignals: string[];
}

const BLOCKED_TLDS = new Set([
  'xxx',
  'porn',
  'sex',
  'adult',
  'sexy',
  'webcam',
  'onion',
]);

const URL_SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'rebrand.ly',
  'tiny.cc',
  'buff.ly',
  'adf.ly',
  'bc.vc',
  'v.gd',
]);

// Known high-risk / adult / piracy / darknet / scam domains or brand roots
const BLOCKED_DOMAIN_SUBSTRINGS = [
  // Adult / Porn / Cam / Escort / Nudify
  'pornhub',
  'xvideos',
  'xnxx',
  'xhamster',
  'redtube',
  'youporn',
  'spankbang',
  'eporner',
  'brazzers',
  'bangbros',
  'naughtyamerica',
  'chaturbate',
  'stripchat',
  'bongacams',
  'myfreecams',
  'camsoda',
  'onlyfans',
  'fansly',
  'rule34',
  'nhentai',
  'e621',
  'hanime',
  'hentai',
  'eroprofile',
  'motherless',
  'livejasmin',
  'adultfriendfinder',
  'ashleymadison',
  'nudify',
  'undressai',
  'deepnude',
  // Piracy / Warez / Torrent / Cheats
  'thepiratebay',
  'piratebay',
  '1337x',
  'rarbg',
  'fitgirl-repacks',
  'skidrow',
  'igetintopc',
  'oceanofgames',
  'pirateproxy',
  'fmovies',
  '123movies',
  'soap2day',
  // Darknet / Illicit / Cybercrime
  'silkroad',
  'alphabay',
  'empiremarket',
  'darknet',
  'darkweb',
  'carding',
  'fullz',
  'stalkerware',
  // High-risk spam / illegal gambling
  'slotgacor',
  'slot-gacor',
  'judol',
];

// Domain tokens matched against split hostname labels (prevents false positives like "essex" or "analyst")
const BLOCKED_DOMAIN_TOKENS = new Set([
  // Adult
  'porn',
  'porno',
  'xxx',
  'nsfw',
  'hentai',
  'erotic',
  'erotica',
  'fetish',
  'bdsm',
  'escort',
  'escorts',
  'camgirl',
  'camgirls',
  'sexchat',
  'adultchat',
  'brothel',
  'prostitute',
  'prostitution',
  'milf',
  'fap',
  'nudify',
  'deepnude',
  'stripper',
  // Illegal drugs / controlled substances
  'cocaine',
  'heroin',
  'meth',
  'methamphetamine',
  'fentanyl',
  'mdma',
  'ecstasy',
  'psilocybin',
  'shrooms',
  'ketamine',
  'steroids',
  'anabolic',
  'sarms',
  'kratom',
  'cannabis',
  'marijuana',
  'weed',
  'thc',
  'noprescription',
  // Piracy / Cybercrime / Fraud
  'warez',
  'keygen',
  'cracked',
  'torrent',
  'torrents',
  'nulled',
  'carding',
  'cvv',
  'fullz',
  'skimmer',
  'booter',
  'stresser',
  'ddos',
  'aimbot',
  'wallhack',
  'fakeid',
  'counterfeit',
  'phishing',
  'ransomware',
  'spyware',
  'stalkerware',
  // Weapons / Extremism
  'ghostgun',
  'silencer',
  'explosives',
  'bombmaking',
  // Scam / Spam
  'ponzi',
  'hyip',
  'judol',
  'togel',
]);

// Compound domain patterns (matched on full hostname)
const BLOCKED_DOMAIN_PATTERNS: Array<{ re: RegExp; risk: SiteSafetyRisk; label: string }> = [
  { re: /(^|[.-])(porn|xxx|nsfw|hentai|escort|nudify|undress)([.-]|$)/i, risk: 'adult_explicit', label: 'adult_domain_pattern' },
  { re: /(^|[.-])(sex-?cam|live-?sex|adult-?video|cam-?chat)([.-]|$)/i, risk: 'adult_explicit', label: 'adult_cam_pattern' },
  { re: /(^|[.-])(buy-?(xanax|adderall|oxy|valium|weed|cocaine|steroids)|no-?prescription|research-?chem)([.-]|$)/i, risk: 'illegal_drugs', label: 'illicit_pharma_pattern' },
  { re: /(^|[.-])(free-?(robux|vbucks)|mod-?apk|apk-?mod|crack-?download|keygen)([.-]|$)/i, risk: 'piracy_malware_fraud', label: 'piracy_scam_pattern' },
  { re: /(^|[.-])(fake-?id|buy-?(followers|passport|ssn)|smm-?panel)([.-]|$)/i, risk: 'piracy_malware_fraud', label: 'fraud_service_pattern' },
  { re: /(^|[.-])(slot-?gacor|situs-?judi|judi-?online)([.-]|$)/i, risk: 'unlicensed_gambling_scam', label: 'illegal_gambling_pattern' },
];

// High-confidence text phrases (1 hit = block)
const HIGH_CONFIDENCE_TEXT_RULES: Array<{ re: RegExp; risk: SiteSafetyRisk; label: string }> = [
  { re: /\bRTA-5042-1996-1400-1577-RTA\b/i, risk: 'adult_explicit', label: 'rta_adult_meta' },
  { re: /\b(pornography|hardcore porn|free porn videos|live sex cams|xxx videos|hentai manga|adult webcam|escort directory|undress ai|nudify photos)\b/i, risk: 'adult_explicit', label: 'explicit_adult_phrase' },
  { re: /\b(buy cocaine|buy heroin|buy fentanyl|buy methamphetamine|no prescription required|order xanax online|darknet market|darkweb vendor|research chemicals for sale)\b/i, risk: 'illegal_drugs', label: 'illegal_drug_phrase' },
  { re: /\b(cracked software download|free keygen|pirated movies|torrent tracker|buy stolen credit cards|cvv shop|fullz for sale|fake id cards|ddos for hire|undetectable spyware|stalkerware)\b/i, risk: 'piracy_malware_fraud', label: 'illegal_cyber_phrase' },
  { re: /\b(how to make a bomb|untraceable ghost gun|3d printed firearm files|self-harm encouragement|suicide methods)\b/i, risk: 'weapons_extremism_harm', label: 'harm_extremism_phrase' },
  { re: /\b(guaranteed crypto doubler|ponzi scheme|slot gacor hari ini|situs judi slot)\b/i, risk: 'unlicensed_gambling_scam', label: 'scam_phrase' },
];

// Secondary corroborating signals (2+ distinct hits in page content = block)
const CORROBORATING_TEXT_SIGNALS: Array<{ re: RegExp; risk: SiteSafetyRisk; label: string }> = [
  { re: /\b(18\+ only|adults only|explicit adult content|must be 18 or older)\b/i, risk: 'adult_explicit', label: 'age_gate_18_plus' },
  { re: /\b(nsfw|erotic|fetish|bdsm|onlyfans|cam model|escort)\b/i, risk: 'adult_explicit', label: 'adult_keyword' },
  { re: /\b(controlled substance|illicit drugs|psychedelics|psilocybin|kratom|anabolic steroids)\b/i, risk: 'illegal_drugs', label: 'drug_keyword' },
  { re: /\b(warez|nulled scripts|torrent|magnet link|keygen|crack patch|mod apk)\b/i, risk: 'piracy_malware_fraud', label: 'piracy_keyword' },
  { re: /\b(carding|cc dumps|fake passport|phishing kit|ransomware)\b/i, risk: 'piracy_malware_fraud', label: 'fraud_keyword' },
];

function extractHostname(rawUrlOrDomain: string): { hostname: string; fullUrl: string } {
  const cleaned = sanitizeText(rawUrlOrDomain, 512);
  if (!cleaned) return { hostname: '', fullUrl: '' };
  try {
    const withScheme = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    const parsed = new URL(withScheme);
    return {
      hostname: parsed.hostname.replace(/^www\./, '').toLowerCase(),
      fullUrl: parsed.toString(),
    };
  } catch {
    return {
      hostname: cleaned.replace(/^www\./, '').toLowerCase().split('/')[0] || '',
      fullUrl: cleaned,
    };
  }
}

export function formatSafetyRejectionMessage(res: SiteSafetyResult): string {
  const categoryLabels: Record<SiteSafetyRisk, string> = {
    adult_explicit: 'adult or sexually explicit content',
    illegal_drugs: 'illegal drugs or controlled substances',
    piracy_malware_fraud: 'piracy, malware, cybercrime, or fraudulent services',
    weapons_extremism_harm: 'weapons, self-harm, or extremist content',
    unlicensed_gambling_scam: 'unlicensed gambling or financial scams',
    url_obfuscation: 'URL shorteners or obfuscated redirects',
  };
  const label = res.riskCategory ? categoryLabels[res.riskCategory] : 'unsafe or restricted content';
  return `Blocked by Verdicta Safety Policy: sites involving ${label} cannot be added or reviewed.`;
}

/**
 * Layer 1: Pre-flight check on URL, domain, brand name, and user notes before any fetch or DB write.
 */
export function evaluateSiteSafetyInput(params: {
  urlOrDomain?: string;
  name?: string;
  notes?: string;
}): SiteSafetyResult {
  const signals: string[] = [];
  const { hostname, fullUrl } = extractHostname(params.urlOrDomain || '');

  if (hostname) {
    const labels = hostname.split('.').filter(Boolean);
    const tld = labels[labels.length - 1] || '';

    if (BLOCKED_TLDS.has(tld)) {
      return {
        safe: false,
        riskCategory: 'adult_explicit',
        reason: `Blocked restricted TLD .${tld}`,
        matchedSignals: [`tld:${tld}`],
      };
    }

    if (URL_SHORTENER_HOSTS.has(hostname)) {
      return {
        safe: false,
        riskCategory: 'url_obfuscation',
        reason: `URL shortener (${hostname}) is not allowed; submit the canonical destination domain.`,
        matchedSignals: [`shortener:${hostname}`],
      };
    }

    for (const sub of BLOCKED_DOMAIN_SUBSTRINGS) {
      if (hostname.includes(sub)) {
        return {
          safe: false,
          riskCategory: 'adult_explicit',
          reason: `Domain matched restricted safety blocklist (${sub}).`,
          matchedSignals: [`domain_sub:${sub}`],
        };
      }
    }

    const tokenParts = hostname
      .split(/[.-_]+/)
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
    for (const tok of tokenParts) {
      if (BLOCKED_DOMAIN_TOKENS.has(tok)) {
        return {
          safe: false,
          riskCategory: 'piracy_malware_fraud',
          reason: `Domain token "${tok}" is not permitted under Verdicta safety policy.`,
          matchedSignals: [`domain_tok:${tok}`],
        };
      }
    }

    for (const pat of BLOCKED_DOMAIN_PATTERNS) {
      if (pat.re.test(hostname) || pat.re.test(fullUrl)) {
        return {
          safe: false,
          riskCategory: pat.risk,
          reason: `URL matched safety pattern (${pat.label}).`,
          matchedSignals: [pat.label],
        };
      }
    }
  }

  const combinedText = [params.name || '', params.notes || '', fullUrl]
    .filter(Boolean)
    .join(' ');

  if (combinedText) {
    const textCheck = evaluateSiteSafetyText(combinedText);
    if (!textCheck.safe) {
      return textCheck;
    }
    signals.push(...textCheck.matchedSignals);
  }

  return { safe: true, matchedSignals: signals };
}

/**
 * Layer 2: Evaluates fetched HTML metadata, page title, headings, and body excerpt.
 */
export function evaluateSiteSafetyText(text: string, metaRating?: string): SiteSafetyResult {
  const normalizedRating = (metaRating || '').trim().toLowerCase();
  if (
    normalizedRating &&
    (/\badult\b/.test(normalizedRating) ||
      /\bmature\b/.test(normalizedRating) ||
      normalizedRating.includes('rta-5042'))
  ) {
    return {
      safe: false,
      riskCategory: 'adult_explicit',
      reason: `Site declares adult/restricted rating metadata (${normalizedRating}).`,
      matchedSignals: [`meta_rating:${normalizedRating}`],
    };
  }

  const sample = sanitizeText(text, 8000);
  if (!sample) return { safe: true, matchedSignals: [] };

  for (const rule of HIGH_CONFIDENCE_TEXT_RULES) {
    if (rule.re.test(sample)) {
      return {
        safe: false,
        riskCategory: rule.risk,
        reason: `Content matched high-confidence safety rule (${rule.label}).`,
        matchedSignals: [rule.label],
      };
    }
  }

  const matched: Array<{ risk: SiteSafetyRisk; label: string }> = [];
  for (const sig of CORROBORATING_TEXT_SIGNALS) {
    if (sig.re.test(sample)) {
      matched.push({ risk: sig.risk, label: sig.label });
    }
  }

  if (matched.length >= 2) {
    return {
      safe: false,
      riskCategory: matched[0].risk,
      reason: `Content triggered multiple safety signals (${matched.map((m) => m.label).join(', ')}).`,
      matchedSignals: matched.map((m) => m.label),
    };
  }

  return {
    safe: true,
    matchedSignals: matched.map((m) => m.label),
  };
}
