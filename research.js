// Source ranking, duplicate detection and claim checking. Pure functions: no network, no keys.
// These are wording checks. They catch mismatches; they cannot prove that something is true.

const NEWS = {
  "reuters.com": "Reuters", "apnews.com": "AP News", "bbc.com": "BBC", "bbc.co.uk": "BBC", "bloomberg.com": "Bloomberg",
  "ft.com": "Financial Times", "theguardian.com": "The Guardian", "nytimes.com": "The New York Times",
  "washingtonpost.com": "The Washington Post", "wsj.com": "The Wall Street Journal", "economist.com": "The Economist",
  "aljazeera.com": "Al Jazeera", "cnn.com": "CNN", "dw.com": "DW", "france24.com": "France 24", "npr.org": "NPR",
  "cnbc.com": "CNBC", "techcrunch.com": "TechCrunch", "theverge.com": "The Verge", "arstechnica.com": "Ars Technica",
  "premiumtimesng.com": "Premium Times", "punchng.com": "Punch", "guardian.ng": "The Guardian Nigeria",
  "vanguardngr.com": "Vanguard", "channelstv.com": "Channels TV", "thecable.ng": "TheCable", "dailytrust.com": "Daily Trust",
  "businessday.ng": "BusinessDay", "tvcnews.tv": "TVC News", "espn.com": "ESPN", "skysports.com": "Sky Sports"
};
// [publisher, words that show a claim is about that organisation]
const OFFICIAL = {
  "openai.com": ["OpenAI", /openai|chatgpt|\bgpt|sora/i], "anthropic.com": ["Anthropic", /anthropic|claude/i],
  "claude.com": ["Anthropic", /anthropic|claude/i], "blog.google": ["Google", /google|gemini/i],
  "deepmind.google": ["Google DeepMind", /google|deepmind|gemini/i], "ai.google.dev": ["Google", /google|gemini/i],
  "about.google": ["Google", /google/i], "ai.meta.com": ["Meta", /\bmeta\b|llama/i], "about.fb.com": ["Meta", /\bmeta\b|facebook|instagram|whatsapp/i],
  "microsoft.com": ["Microsoft", /microsoft|copilot|windows|azure|xbox/i], "apple.com": ["Apple", /apple|iphone|ipad|\bios\b|\bmac/i],
  "nvidia.com": ["NVIDIA", /nvidia|geforce/i], "who.int": ["World Health Organization", /\bWHO\b|World Health/],
  "un.org": ["United Nations", /united nations|\bUN\b/i], "worldbank.org": ["World Bank", /world bank/i], "imf.org": ["IMF", /\bIMF\b|monetary fund/i],
  "fifa.com": ["FIFA", /fifa|world cup/i], "cafonline.com": ["CAF", /\bCAF\b|AFCON/i], "premierleague.com": ["Premier League", /premier league/i]
};
const RESEARCH = { "arxiv.org": "arXiv (preprint)", "nature.com": "Nature", "science.org": "Science", "thelancet.com": "The Lancet", "nejm.org": "NEJM" };
const REFERENCE = { "wikipedia.org": "Wikipedia", "britannica.com": "Britannica" };
export const SOCIAL_SITES = ["facebook.com", "instagram.com", "tiktok.com", "x.com", "twitter.com", "reddit.com", "quora.com", "pinterest.com", "youtube.com"];
const COPIES = ["msn.com", "news.google.com", "news.yahoo.com", "flipboard.com", "newsbreak.com"];

const hostOf = url => new URL(url).hostname.toLowerCase().replace(/^(www|m|amp)\./, "");
const under = (host, list) => list.find(d => host === d || host.endsWith("." + d));

export function publisherOf(url) {
  const host = hostOf(url);
  const opinion = /\/(opinion|opinions|commentisfree|editorials?|columns?|columnists?)\//i.test(new URL(url).pathname);
  const make = (publisher, tier) => ({ publisher, tier, opinion, reliable: ["official", "research", "news"].includes(tier) || publisher === "Britannica" });
  if (under(host, SOCIAL_SITES)) return make(host, "social");
  // forums on a company's own domain are written by the public
  if (/^(community|forum|forums|answers|discuss)\./.test(host)) return make(host, "unknown");
  let d;
  if ((d = under(host, Object.keys(OFFICIAL)))) return make(OFFICIAL[d][0], "official");
  if (/\.(gov|mil|int)(\.[a-z]{2})?$/.test(host)) return make(host, "official");
  if ((d = under(host, Object.keys(NEWS)))) return make(NEWS[d], "news");
  if ((d = under(host, Object.keys(RESEARCH)))) return make(RESEARCH[d], "research");
  if ((d = under(host, Object.keys(REFERENCE)))) return make(REFERENCE[d], "reference");
  if (/\.edu(\.[a-z]{2})?$/.test(host)) return make(host, "research");
  return make(host, "unknown");
}

// Short paywall or error pages are not the article
export function readable(text) {
  const t = String(text || "").trim();
  return t.length >= 200 && !(t.length < 1200 && /subscribe to (continue|read)|sign in to (continue|read)|enable javascript|access denied|are you a robot/i.test(t)) ? t : "";
}

// Search pages, section fronts and copy sites are not original articles
export function isUnwanted(url) {
  const u = new URL(url);
  return Boolean(under(hostOf(url), COPIES)) || /^\/((world|business|technology|tech|news|politics|sport|markets|africa)\/?)?$/i.test(u.pathname) || /^\/(search|tags?|topics?)(\/|$)/i.test(u.pathname) || (/google\.|bing\.com/.test(u.hostname) && u.searchParams.has("q"));
}

export function preferredDomains(query) {
  const company = Object.keys(OFFICIAL).filter(d => OFFICIAL[d][1].test(query));
  return [...company, "reuters.com", "apnews.com", "bbc.com", "bloomberg.com", "ft.com", "theguardian.com",
    ...(/nigeria|naira|lagos|abuja|ibadan/i.test(query) ? ["premiumtimesng.com", "punchng.com", "channelstv.com", "thecable.ng"] : [])];
}

const STOP = new Set("the a an and or but of to in on at for from by with as is are was were be been has have had it its this that these those he she they his her their will would can could may might not also said says after before over about into than then which who what when where how why new more most one two".split(" "));
// The same article text is examined many times, so each result is worked out once
const memo = fn => { const seen = new Map(); return t => { let v = seen.get(t); if (v === undefined) { if (seen.size >= 500) seen.clear(); seen.set(t, v = fn(t)); } return v; }; };
const flat = memo(t => String(t || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/(\d),(?=\d{3})/g, "$1"));
export const words = memo(t => [...new Set((flat(t).match(/[\p{L}\p{N}]{3,}/gu) || []).filter(w => !STOP.has(w)).map(w => w.replace(/(ing|ed|es|s)$/, "") || w))]);
const wordSet = memo(t => new Set(words(t)));
const squashed = memo(t => flat(t).replace(/[\s-]+/g, ""));
const figuresIn = memo(t => new Set(flat(t).match(/\d+(?:\.\d+)?/g) || []));
const lines = memo(t => t.split(/(?<=[.!?])\s+|\n+/));
const plain = memo(t => (flat(t).match(/[\p{L}\p{N}]+/gu) || []).join(" "));
// Evidence comes from the article body. The headline repeated inside the page is removed, so it cannot prove itself.
const sentences = s => { const title = plain(s.title); return lines(String(s.text || s.content || "")).filter(line => plain(line) !== title); };
const full = s => sentences(s).join(" ") + " " + (s.date || "");

// ---------- Independence ----------
const WIRE = /(?:according to|reported by|first reported by|citing|originally published (?:by|on|in))\s+(?:the\s+)?(Reuters|Associated Press|AP\b|AFP|Bloomberg|Financial Times|BBC)|\((Reuters|AP|AFP)\)/i;
const REPORTED = /\b(Reuters|Associated Press|AP|AFP|Bloomberg|Financial Times|BBC)(?:\s+News)?\s+(?:first\s+)?(?:reported|reports)\b/;
const wireOf = s => { const all = String(s.content + " " + (s.text || "")), m = all.match(WIRE) || all.match(REPORTED); if (!m) return ""; const name = (m[1] || m[2]).toLowerCase(); return name === "ap" || name === "associated press" ? "ap news" : name; };
const grams = memo(t => { const w = flat(t).match(/[\p{L}\p{N}]+/gu) || []; return new Set(w.slice(0, 700).map((_, i) => w.slice(i, i + 5).join(" ")).slice(0, -4)); });
const shingles = s => grams(s.text || s.content);

export function sameReport(a, b) {
  const wa = wireOf(a), wb = wireOf(b), pa = a.publisher.toLowerCase(), pb = b.publisher.toLowerCase();
  if (pa === pb || (wa && (wa === wb || wa === pb)) || wb === pa) return true;
  if (flat(a.title) === flat(b.title) && words(a.title).length >= 5) return true;
  const x = shingles(a), y = shingles(b);
  if (Math.min(x.size, y.size) < 25) return false;
  return [...x].filter(v => y.has(v)).length / Math.min(x.size, y.size) > 0.4;
}

export function originCount(sources) {
  const groups = [];
  for (const s of sources) {
    const hits = groups.filter(g => g.some(o => sameReport(o, s)));
    const merged = [s, ...hits.flat()];
    for (const g of hits) groups.splice(groups.indexOf(g), 1);
    groups.push(merged);
  }
  return groups.length;
}

// The part of a page that best matches the question, so the model sees evidence and not menus
export function excerpt(source, query, max = 900) {
  if (!source.text) return source.content;
  const want = words(query);
  const parts = source.text.split(/(?<=[.!?])\s+/);
  let best = 0, top = -1;
  parts.forEach((_, i) => { const have = words(parts.slice(i, i + 4).join(" ")); const n = want.filter(w => have.includes(w)).length; if (n > top) { top = n; best = i; } });
  return parts.slice(best).join(" ").slice(0, max);
}

// ---------- Claim checking ----------
const CITE = /\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]|【(\d{1,2})[^】]*】/g;
const HEDGE = /\b(alleg\w+|accus\w+|reportedly|rumou?r\w*|unconfirmed|claims? that|claimed)\b/i;
const GUESS = /\b(will|may|might|could|expected to|likely|predicts?|forecasts?|plans? to|i think|in my view|believes?)\b/i;
const DENIAL = /\b(den(y|ies|ied)|false|debunk\w+|no evidence|refut\w+|dismiss\w+|not true)\b/i;
const MONTHS = /\b(january|february|march(?= \d)|april|june|july|august|september|october|november|december)\b/gi;
const MODEL = /\b(?:GPT|Claude|Gemini|Llama|Grok|Qwen|Mistral|DeepSeek|iPhone|Sora)(?:[- ](?:Opus|Sonnet|Haiku|Fable|Mythos|Flash|Pro|Mini))?[- ]?\d+(?:\.\d+)?[a-z]?\b/gi;
const COUNT = /\b(\d+(?:\.\d+)?)\s+(people|persons|killed|dead|injured|percent|passengers|students|workers|soldiers)\b/g;
const squash = t => flat(t).replace(/[\s-]+/g, "");

// Returns what in the claim cannot be found in the cited pages
export function missingFrom(claim, sources, english = true) {
  const all = sources.map(full).join(" "), hay = flat(all), tight = squashed(all), missing = [];
  const known = figuresIn(all);
  if ((flat(claim).match(/\d+(?:\.\d+)?/g) || []).some(n => n.replace(".", "").length >= 2 && !known.has(n))) missing.push("figure");
  for (const m of claim.matchAll(/["“]([^"”]{12,})["”]/g)) if (!hay.includes(flat(m[1]).replace(/[.,!?]+$/, ""))) missing.push("quotation");
  if ((claim.match(MODEL) || []).some(m => !tight.includes(squash(m)))) missing.push("product name");
  if ((claim.match(MONTHS) || []).some(m => !hay.includes(m.toLowerCase().slice(0, 3)))) missing.push("date");
  const names = claim.match(/(?<![.!?]\s|^)\b\p{Lu}[\p{Ll}]+(?:\s+\p{Lu}[\p{Ll}]+)+/gu) || [];
  if (names.some(n => !hay.includes(flat(n.split(/\s+/).at(-1))))) missing.push("name");
  const mine = words(claim);
  if (english && mine.length >= 5) { const have = wordSet(all); if (mine.filter(w => have.has(w)).length / mine.length < 0.35) missing.push("statement"); }
  return [...new Set(missing)];
}

function conflicts(claim, sources) {
  const topic = words(claim);
  const about = t => topic.filter(w => words(t).includes(w)).length >= Math.max(3, topic.length * 0.5);
  const counts = [...flat(claim).matchAll(COUNT)];
  return sources.filter(s => s.reliable).some(s => full(s).split(/(?<=[.!?])\s+/).some(line => about(line) &&
    ((DENIAL.test(line) && !DENIAL.test(claim)) || [...flat(line).matchAll(COUNT)].some(m => counts.some(c => c[2] === m[2] && c[1] !== m[1])))));
}

export function labelClaim(claim, cited, all, english = true) {
  if (!cited.length) return { label: "Unverified", why: "no source cited" };
  const missing = missingFrom(claim, cited, english);
  if (missing.length) return { label: "Unverified", why: missing.join(", ") + (cited.some(s => s.text) ? " not found in the cited page" : " not found in the search snippet (article not read)"), unsupported: true, missing };
  if (conflicts(claim, all)) return { label: "Disputed", why: "sources disagree" };
  const topic = words(claim);
  const hedged = HEDGE.test(claim) || cited.some(s => full(s).split(/(?<=[.!?])\s+/).some(line => HEDGE.test(line) && topic.filter(w => words(line).includes(w)).length >= topic.length * 0.6));
  if (hedged) return { label: "Alleged", why: "the source presents this as a claim" };
  if (cited.every(s => s.opinion)) return { label: "Opinion or prediction", why: "from an opinion piece" };
  if (GUESS.test(claim)) return { label: "Opinion or prediction", why: "not an established fact" };
  const pages = cited.filter(s => s.text);
  if (!pages.length) return { label: "Unverified", why: "article text could not be read" };
  const checks = pages.map(s => ({ s, ...evidenceFor(claim, s, english) }));
  const best = checks.find(c => c.level === "full") || checks.find(c => c.level === "partial");
  if (!best) return { label: "Unverified", why: "the article text does not support this", unsupported: true, missing: checks[0].missing };
  if (best.level === "partial") return { label: "Partly supported", why: "not shown in the article: " + best.missing.join(", "), evidence: best.quote };
  const evidence = best.quote;
  const primary = checks.filter(c => c.level === "full").map(c => c.s).find(s => s.tier === "official" && (/\.(gov|mil)(\.|\/|$)/.test(new URL(s.url).hostname) || Object.entries(OFFICIAL).some(([d, [name, about]]) => s.publisher === name && about.test(claim))));
  if (primary) return { label: "Officially confirmed", why: "primary source: " + primary.publisher, evidence };
  const solid = pages.filter(s => established(s) && supports(claim, s, english));
  if (originCount(solid) >= 2) return { label: "Independently corroborated", why: [...new Set(solid.map(s => s.publisher))].join(" and "), evidence };
  if (solid.length) return { label: ONE, why: solid[0].publisher, evidence };
  // A report that only passes on a company's announcement is still credible reporting of what was announced
  const relay = pages.find(s => established(s) && repeatsAnnouncement(claim, s));
  if (relay) return { label: ONE, why: relay.publisher + ", repeating the organisation's announcement", evidence };
  return { label: "Unverified", why: "insufficient evidence" };
}

// Established publishers, and peer-reviewed journals. A preprint is not one.
const established = s => s.opinion ? false : s.tier === "news" || (s.tier === "research" && /^(Nature|Science|The Lancet|NEJM)$/.test(s.publisher));
const ONE = "Credibly reported — one established source";

// Splits an answer into claims, labels each, and drops citations that do not support their sentence
export function checkClaims(text, sources, english = true) {
  const claims = [];
  const out = text.split(/(```[\s\S]*?(?:```|$))/).map((part, i) => i % 2 ? part : part.split(/((?<=[.!?])[ \t]+(?=[^\[\s])|\n+)/).map((line, j) => {
    if (j % 2) return line;
    const numbers = [...line.matchAll(CITE)].flatMap(m => (m[1] || m[2]).split(","));
    const claim = line.replace(CITE, "").replace(/^\s*(?:[-*>#]+|\d+[.)])\s*/, "").replace(/[*_`]/g, "").trim();
    if (words(claim).length < 4 && !(numbers.length && /\d/.test(claim))) return line;
    const cited = numbers.map(n => sources[Number(n) - 1]).filter(Boolean);
    const result = labelClaim(claim, cited, sources, english);
    claims.push({ claim, cited: cited.length, ...result });
    return result.unsupported ? line.replace(CITE, "").replace(/[ \t]+([.,!?])/g, "$1") + " *(not found in source)*" : line;
  }).join("")).join("");
  return { text: out, claims };
}

export function factBlock(claims, detailed) {
  const show = claims.filter(c => c.unsupported || c.label === "Disputed" || c.label === "Alleged" || c.label === "Partly supported" || (detailed && c.cited)).slice(0, 5);
  const short = t => { const s = t.replace(/[\[\]()<>|]/g, "").replace(/https?:\S+/g, ""); return s.length > 80 ? s.slice(0, 77) + "…" : s; };
  return show.length ? "\n\n**Fact check** (automatic wording check, not proof)\n\n" + show.map(c => "- **" + c.label + ":** " + short(c.claim) + " (" + c.why + ")" + (c.evidence ? "\n  Evidence: “" + c.evidence + "”" : "")).join("\n") : "";
}

// ---------- Evidence ----------
const NEGATION = /\b(not|no|never|denie[sd]|deny)\b|n['’]t\b/i;
// The closest sentence in the article, at most 14 words of it, and what the article does not show
export function evidenceFor(claim, source, english = true) {
  const want = words(claim);
  let line = "", top = 0;
  for (const s of sentences(source)) { const have = wordSet(s); const n = want.filter(w => have.has(w)).length; if (n > top) { top = n; line = s; } }
  const have = wordSet(full(source));
  const absent = want.filter(w => !have.has(w)), missing = missingFrom(claim, [source], english);
  const negated = top >= want.length * 0.6 && NEGATION.test(line) !== NEGATION.test(claim);
  if (negated) missing.push("agreement (one sentence is negated and the other is not)");
  const level = !line || negated || (english && absent.length > want.length * 0.6) ? "none" : missing.length || (english && absent.length > want.length * 0.3) ? "partial" : "full";
  if (level !== "full") missing.push(...absent.slice(0, 4).map(w => "“" + w + "”"));
  const parts = line.split(/\s+/).filter(Boolean);
  const at = Math.max(0, parts.findIndex(p => words(p).some(w => want.includes(w))) - 2);
  const quote = (at ? "…" : "") + parts.slice(at, at + 14).join(" ").replace(/[\[\]()<>*_`|"“”]/g, "") + (at + 14 < parts.length ? "…" : "");
  return { level, quote, missing };
}

// ---------- The article page itself ----------
const GENERIC = new Set("home news latest live technology tech ai business markets world politics sport sports africa nigeria video opinion article page untitled breaking headlines the and".split(" "));
const unescape = t => String(t || "").replace(/&#x([0-9a-f]+);/gi, (a, n) => String.fromCodePoint(parseInt(n, 16) % 0x110000)).replace(/&#(\d+);/g, (a, n) => String.fromCodePoint(n % 0x110000))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;|&gt;/g, " ").replace(/&amp;/g, "&");

export function cleanTitle(title, publisher = "") {
  let t = unescape(title).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const tail = t.match(/^(.*?)\s+[-|–—]\s+([^-|–—]+)$/);
  if (tail && publisher && plain(tail[2]).includes(plain(publisher).split(" ")[0])) t = tail[1];
  return t.slice(0, 200);
}
export function isGeneric(title, publisher = "") {
  const w = plain(cleanTitle(title, publisher)).split(" ").filter(x => x && !plain(publisher).split(" ").includes(x));
  return !w.length || w.every(x => GENERIC.has(x)) || /are you a robot|access denied|just a moment|page not found|subscribe to/i.test(title);
}

function realDate(value) {
  const t = Date.parse(value);
  return /^\d{4}-\d\d-\d\d/.test(value || "") && t > Date.parse("1995-01-01") && t < Date.now() + 86400000 ? value.slice(0, 25) : "";
}
// Headline and publication date as the page states them. Modified dates are never used.
export function pageDetails(html, publisher = "") {
  const meta = {};
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const key = tag.match(/\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i), value = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (key && value) meta[key[1].toLowerCase()] ||= value[1] ?? value[2];
  }
  const json = key => { const m = html.match(new RegExp('"' + key + '"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"')); if (!m) return ""; try { return JSON.parse('"' + m[1] + '"'); } catch { return ""; } };
  const title = [json("headline"), meta["og:title"], meta["twitter:title"], html.match(/<h1\b[^>]*>([\s\S]{1,400}?)<\/h1>/i)?.[1]]
    .map(t => t ? cleanTitle(t, publisher) : "").find(t => t && !isGeneric(t, publisher)) || "";
  const date = [json("datePublished"), meta["article:published_time"], meta["datepublished"], meta["pubdate"]].map(realDate).find(Boolean) || "";
  return { title, date, opinion: /opinion|editorial|column/i.test(meta["article:section"] || "") };
}

// Keeps results that share a specific word with the question, when any do
export function relevantOnly(results, query) {
  const want = words(query).filter(w => !GENERIC.has(w) && !["today", "current", "recent", "new"].includes(w));
  const hits = results.filter(r => { const have = new Set(words(r.title + " " + r.content + " " + r.text)); return want.some(w => have.has(w)); });
  return want.length && hits.length ? hits : results;
}

// ---------- Headlines ----------
// A report that repeats an organisation's own announcement is not independent confirmation of it
const repeatsAnnouncement = (claim, s) => Object.values(OFFICIAL).some(([name, about]) => about.test(claim) &&
  new RegExp("\\b" + name + "(?:'s)?\\s+(?:\\w+\\s+)?(said|says|announced|announces|confirmed|stated)\\b|\\b(according to|announcement (by|from))\\s+" + name + "\\b", "i").test(flat(s.text || s.content)));

// Stricter than a citation check: at least half the claim's words and every detail (denials are caught by conflicts)
function supports(claim, s, english = true) {
  const mine = words(claim), have = new Set(words(full(s)));
  return mine.length > 0 && mine.filter(w => have.has(w)).length / mine.length >= 0.5 && evidenceFor(claim, s, english).level === "full" && !repeatsAnnouncement(claim, s);
}

export function headlineLabel(source, all) {
  const title = source.title;
  if (HEDGE.test(title)) return { label: "Alleged", confirmed: false };
  if (GUESS.test(title)) return { label: "Opinion or prediction", confirmed: false };
  if (conflicts(title, all)) return { label: "Disputed", confirmed: false };
  if (!source.text) return { label: "Unverified — article text could not be read", confirmed: false };
  if (source.opinion) return { label: "Opinion piece", confirmed: false };
  if (source.generic) return { label: "Unverified — original headline unavailable", confirmed: false };
  const own = evidenceFor(title, source);
  if (own.level !== "full") return { label: own.level === "partial" ? "Partly supported" : "Unverified — article text does not support the headline", confirmed: false, evidence: own };
  const solid = all.filter(s => s.text && established(s) && supports(title, s));
  if (originCount(solid) >= 2) return { label: "Independently corroborated", confirmed: true };
  if (source.tier === "official") return { label: "Officially confirmed by a primary source (not independent confirmation)", confirmed: true };
  if (established(source)) return { label: ONE + (repeatsAnnouncement(title, source) ? " (repeats an official announcement)" : ""), confirmed: false, credible: true };
  return { label: "Unverified — insufficient evidence", confirmed: false };
}

// The app writes news lists itself, so an unchecked headline can never sit under "Confirmed"
export function headlineReply(sources, line) {
  const items = sources.filter(s => /^https?:\/\//i.test(s.url || "")).slice(0, 8).map(s => ({ s, ...headlineLabel(s, sources) }));
  const detail = ({ s, evidence }) => {
    if (!s.text) return "\n  Limitation: the article could not be read, so nothing in it was checked.";
    const e = evidence || evidenceFor(s.title, s);
    return (e.quote ? "\n  Evidence: “" + e.quote + "”" : "\n  Evidence: none found") + (e.level !== "full" && e.missing.length ? "\n  Missing: " + e.missing.join(", ") : "") +
      (s.pageFailed ? "\n  Limitation: the publisher’s page could not be opened; text came from the search service." : "");
  };
  const list = group => group.map(i => "- **" + i.label + ":** " + line(i.s) + detail(i)).join("\n");
  const sections = [["Confirmed headlines", items.filter(i => i.confirmed)], ["Credibly reported", items.filter(i => i.credible)], ["Not confirmed", items.filter(i => !i.confirmed && !i.credible)]];
  const read = items.filter(i => i.s.text).length;
  return sections.filter(([, g]) => g.length).map(([name, g]) => "**" + name + "**\n\n" + list(g)).join("\n\n") +
    "\n\nFound " + items.length + " articles; article text was retrieved for " + read + ".";
}

// Removes "verified" claims the model made for itself
export function honestWording(text, claims = []) {
  return text.split(/(```[\s\S]*?(?:```|$))/).map((part, i) => i % 2 ? part : part
    .replace(/^([ \t]*(?:#{1,6}[ \t]*|\*\*))[^\n]*\b(confirmed|verified)\b[^\n]*$/gim, (all, mark) => /\b(not|un)/i.test(all) ? all : "**Reports**")
    .replace(/[^\n.!?]*\bindependently (verified|confirmed)\b[^\n.!?]*[.!?]?/gi, sentence =>
      /\b(not|no|never|cannot|couldn't|could not)\b|n't\b/i.test(sentence) || claims.some(c => c.label === "Independently corroborated" && sentence.includes(c.claim.slice(0, 40))) ? sentence : sentence + " *(not independently verified)*")).join("");
}
