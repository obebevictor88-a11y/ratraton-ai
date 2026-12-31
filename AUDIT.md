# RATRATON AI: research system audit

Date: 31 December 2026. Nothing was deployed.

## Main finding
**Real-world testing has not been done yet.** The workspace used to build this has no access to news sites or Tavily. No publisher passed, and none is known to block the app. Run the live test from your Codespace.

## Real websites in the run from the workspace
| Website | Successfully tested | Blocked by publisher | Result |
|---|---|---|---|
| BBC, The Guardian, NPR, Al Jazeera, Bloomberg, Financial Times, DW, Premium Times, OpenAI | No | Not known | UNREACHABLE: the address could not be looked up |
| Reuters, AP | No | Not known | SKIPPED: no Tavily key |

The only live-script pass was an invalid address being reported as unread. It proves nothing about publishers. The full record is in `live-report.md`.

## Two separate kinds of test
| Kind | Command | Result |
|---|---|---|
| Simulated app tests | `node test/worker.test.mjs` | 31 passed, 0 failed |
| Simulated research tests | `node --test test/research.test.mjs` | 22 passed, 0 failed |
| Live web test | `node live/research.live.mjs` | 1 pass, 10 unreachable, 3 skipped |

The live script's logic was also dry-run against stand-in responses to find crashes. Those results are not evidence and are not saved.

## What the live test checks
- Original links open
- Page headline matches the publisher's own feed headline
- Page date is within 36 hours of the feed date
- Evidence quote appears in the retrieved text and on the original page
- A real sentence is accepted; invented, part-supported and altered claims are not
- Inaccessible pages are reported as unread
- Search results link to working pages

Source independence is marked REVIEW: a script cannot prove two reports are independent. Syndicated copies are covered by simulated tests only. Reuters and AP have no feed here, so their headlines and dates are not compared.

With `TAVILY_API_KEY` set, a run costs about 6 credits. The key is not printed or saved. BLOCKED and UNREACHABLE never count as passes.

## CPU use (Node on a test machine, not Cloudflare)
| Work | Before | After, warm | After, first run |
|---|---|---|---|
| Label 6 headlines | 88 ms | 9 ms | 21 ms |
| Check a 10-claim answer | 111 ms | 9 ms | 14 ms |

Repeated text processing is now cached. These figures can still exceed the 10 ms limit of Cloudflare's free plan. Check CPU time in your Worker logs.

## Changed files
- `worker.js`, `research.js`: research system; caching added in `research.js`
- `test/worker.test.mjs`, `test/research.test.mjs`: simulated tests
- `live/research.live.mjs` (new): live test
- `live-report.md`: record of the last live run
- `.assetsignore`: keeps `research.js`, `AUDIT.md`, `live` and `live-report.md` private
- `README.md`: test notes

## Remaining weaknesses
- Real publisher behaviour, live Tavily and live AI models are untested.
- Evidence matching compares words, not meaning.
- Copied reports without attribution may count as independent.
- Some publishers may block the app, leaving headlines or dates unavailable.
- Feed headlines and dates sometimes differ from the page's for good reasons, so check each FAIL by hand.
- Opinion detection is basic, and the publisher list is fixed.
- The live test calls the page reader and search directly, not the whole chat with a real AI model.
