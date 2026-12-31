import assert from "node:assert/strict";
import { test } from "node:test";
import { publisherOf, isUnwanted, originCount, labelClaim, checkClaims, headlineReply, honestWording, readable, sameReport, evidenceFor, pageDetails, isGeneric } from "../research.js";

const body = "The central bank raised the interest rate to 27 percent on Tuesday in Abuja.";
const src = (url, extra = {}) => ({ url, ...publisherOf(url), title: "Rate decision " + url, content: body, text: body, date: "", ...extra });
const claim = "The central bank raised the interest rate to 27 percent.";
const a = src("https://reuters.com/a");
const b = src("https://bbc.com/b", { text: "Borrowing will cost more after policymakers in Abuja lifted the interest rate to 27 percent; the central bank raised it on Tuesday.", content: "" });
const label = (c, cited, all = cited) => labelClaim(c, cited, all).label;

test("trusted and untrusted publishers", () => {
  assert.equal(publisherOf("https://www.reuters.com/x").reliable, true);
  for (const u of ["https://reuters.com.evil.net/x", "https://randomnews.io/x", "https://community.openai.com/x"]) assert.equal(publisherOf(u).reliable, false, u);
});
test("official announcements confirm only their own organisation", () => {
  const o = src("https://openai.com/news/x", { text: "OpenAI today released a new voice feature for ChatGPT users.", content: "" });
  assert.equal(label("OpenAI released a new voice feature for ChatGPT.", [o]), "Officially confirmed");
  assert.notEqual(label("A new voice feature was released for users today.", [o]), "Officially confirmed");
});
test("duplicate and syndicated copies count once", () => {
  const long = Array.from({ length: 60 }, (_, i) => "word" + i).join(" ");
  assert.equal(originCount([src("https://one.com/a", { text: long }), src("https://two.com/b", { text: long })]), 1);
  assert.equal(originCount([a, src("https://punchng.com/c", { text: body + " (Reuters)" })]), 1);
});
test("two independent sources", () => {
  assert.equal(label(claim, [a, b]), "Independently corroborated");
  assert.equal(label(claim, [a]), "Credibly reported — one established source");
});
test("unsupported claims and invented details lose their citation", () => {
  const r = checkClaims("The central bank raised the interest rate to 35 percent [1].", [a]);
  assert.equal(r.claims[0].unsupported, true);
  assert.doesNotMatch(r.text, /\[1\]/);
  assert.equal(checkClaims("OpenAI has launched GPT-9 for every single user [1].", [a]).claims[0].unsupported, true);
});
test("invented and non-article links", () => {
  assert.ok(isUnwanted("https://google.com/search?q=x"));
  assert.ok(isUnwanted("https://msn.com/en/news/x"));
  assert.ok(!isUnwanted("https://reuters.com/world/x"));
});
test("allegations are not presented as facts", () => {
  const s = src("https://reuters.com/z", { text: "Police allege the director stole company funds over several years.", content: "" });
  assert.equal(label("The director stole company funds over several years.", [s]), "Alleged");
});
test("conflicting reports", () => {
  const x = src("https://reuters.com/c", { text: "The Lagos market fire killed 12 people.", content: "" });
  const y = src("https://bbc.com/d", { text: "Officials say the Lagos market fire killed 30 people.", content: "" });
  assert.equal(label("The Lagos market fire killed 12 people.", [x], [x, y]), "Disputed");
});
test("snippet only is never confirmed", () => {
  assert.equal(label(claim, [{ ...a, text: "" }, { ...b, text: "", content: body }]), "Unverified");
});
const line = s => s.title + " " + s.url;
const official = (extra = {}) => src("https://openai.com/n", { title: "OpenAI releases new voice feature for ChatGPT", text: "OpenAI releases a new voice feature for ChatGPT.", content: "", ...extra });
test("unverified headlines never sit under confirmed", () => {
  const out = headlineReply([official(), src("https://blog.example/x", { title: "Secret robot army revealed in Lagos" })], line);
  const [yes, no] = out.split("**Not confirmed**");
  assert.doesNotMatch(yes, /robot army/);
  assert.match(no, /Unverified — [^\n]*Secret robot army/);
});
test("an announcement repeated by the press is not independent confirmation", () => {
  const copy = url => src(url, { title: "ChatGPT gets voice feature", text: "OpenAI announced that it releases a new voice feature for ChatGPT.", content: "" });
  const out = headlineReply([official(), copy("https://reuters.com/v"), copy("https://bbc.com/v")], line);
  assert.match(out, /Officially confirmed by a primary source/);
  assert.doesNotMatch(out, /\*\*Independently corroborated/);
});
test("model cannot award its own verified heading or wording", () => {
  const out = honestWording("## Latest verified news\nThis was independently verified by us.");
  assert.doesNotMatch(out, /verified news/);
  assert.match(out, /not independently verified/);
});
test("a single Bloomberg report is credible, and a weak site is not", () => {
  const one = src("https://bloomberg.com/a");
  assert.equal(label(claim, [one]), "Credibly reported — one established source");
  assert.match(headlineReply([{ ...one, title: claim }], line), /\*\*Credibly reported\*\*/);
  assert.equal(label(claim, [src("https://unknown.example/a")]), "Unverified");
});
test("reports built on one original are not corroboration", () => {
  const first = src("https://bloomberg.com/a"), copy = src("https://cnbc.com/b", { text: "Bloomberg News reported that " + body });
  assert.ok(sameReport(first, copy));
  assert.equal(label(claim, [first, copy]), "Credibly reported — one established source");
});
test("inaccessible pages are not treated as read", () => {
  assert.equal(readable("Subscribe to continue reading. ".repeat(10)), "");
  assert.match(headlineReply([{ ...a, text: "" }], line), /could not be read[\s\S]*retrieved for 0/);
});
test("section fronts are not articles", () => {
  for (const u of ["https://reuters.com/", "https://reuters.com/world/"]) assert.ok(isUnwanted(u), u);
});
test("generic titles are recognised", () => {
  for (const t of ["AI - Bloomberg", "Technology | Bloomberg", "Bloomberg - Are you a robot?"]) assert.ok(isGeneric(t, "Bloomberg"), t);
  assert.ok(!isGeneric("Nvidia shares fall after export ruling - Bloomberg", "Bloomberg"));
});
test("a headline the article does not support is not verified by repeating itself", () => {
  const s = src("https://reuters.com/h", { title: "Nigeria bans all rice imports", text: "Nigeria bans all rice imports\nTraders discussed storage costs in Kano this week.", content: "" });
  const out = headlineReply([s], line);
  assert.match(out, /does not support the headline/);
  assert.doesNotMatch(out, /\*\*Credibly/);
});
test("mismatched claims: partial support and negation are explained", () => {
  const part = evidenceFor("The central bank raised the interest rate to 27 percent and banned dollar accounts.", a);
  assert.equal(part.level, "partial");
  assert.ok(part.missing.length);
  const not = src("https://reuters.com/n", { text: "The central bank has not raised the interest rate." });
  assert.equal(label("The central bank has raised the interest rate.", [not]), "Unverified");
});
test("evidence quotes stay short", () => {
  assert.ok(evidenceFor(claim, a).quote.split(" ").length <= 14);
});
test("wrong publication dates are refused", () => {
  const meta = d => '<meta property="article:published_time" content="' + d + '">';
  for (const d of ["2999-01-01", "yesterday", "1970-01-01"]) assert.equal(pageDetails(meta(d)).date, "", d);
  assert.equal(pageDetails('<meta property="article:modified_time" content="2026-05-01">').date, "");
  assert.equal(pageDetails('{"datePublished":"2026-05-01T10:00:00Z"}').date, "2026-05-01T10:00:00Z");
});
test("opinion pieces are not factual reporting", () => {
  assert.equal(label(claim, [src("https://theguardian.com/commentisfree/x")]), "Opinion or prediction");
});
