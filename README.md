# <picture><source media="(prefers-color-scheme: dark)" srcset="docs/logo-on-dark.svg"><img src="docs/logo-on-light.svg" alt="" width="34" height="34" align="absmiddle"></picture> Threadleaf · Personal knowledge desk

<!-- release -->
**Trace a decision to a note.** Search a topic in a private notebook and inspect the matching lines. Export the cited passages with their source locations.

[Read the full case study](docs/case-study.md) · [Evidence search](docs/workspace.jpg) · [Topic pages](docs/topic-pages.jpg) · [Notebook health](docs/notebook-health.jpg)

[![Evidence search](docs/workspace.jpg)](docs/workspace.jpg)

A question about onboarding returns matching passages. Each result names its note and points to the original line.

| Topic pages | Notebook health |
| --- | --- |
| [![Topic pages](docs/topic-pages.jpg)](docs/topic-pages.jpg) | [![Notebook health](docs/notebook-health.jpg)](docs/notebook-health.jpg) |
| The notebook groups related material into browsable topics. A topic can narrow the search before matching passages are ranked. | Unresolved links, missing tags and isolated notes give the writer a practical editing list as the collection grows. |

**Try it locally**  
Ask about onboarding in the starter notebook. Select a topic and save cited passages. Topic selection narrows the notes before ranking. Open a result to check the original wording.

An original browser-local project inspired by the workflow of [Arjun Selvam's SecondBrain](https://github.com/arjunitdev/SecondBrain). It does not reuse that project's code or notes. Threadleaf takes a different approach: an offline-capable web UI uses extractive search and exact line references rather than asking a language model to summarize.

## Why use it?

A small team or individual can retrieve old decisions quickly, track sources, and spot broken references without sending notes to an AI API. The bundled notebook uses fictional project material. Try **What did we decide about onboarding?**, then open a source line from the result.

## Problems solved

| Problem | Threadleaf's approach |
| --- | --- |
| Decisions get buried in meeting notes and exports | Search the whole notebook and open the exact cited line |
| Tags and links are easy to forget | Generate topic pages and flag unresolved or isolated notes |
| A rewritten summary can obscure the original | Keep the source text separate and retrieve verbatim passages |
| Notes should not need an external API | Store them in the browser and use local extractive search |
| A browser reset can erase local data | Export a versioned JSON backup and restore it with confirmation |

## Data model

| Entity | Fields or relationship |
| --- | --- |
| Note | Stable ID, title, raw text, tags, source or quick-log type, date |
| Topic | One normalized tag mapped to the notes carrying it |
| Link | A `[[target]]` reference resolved by unique title or note ID |
| Search hit | Source note ID, original line number, excerpt, matched terms, ranking score |
| Backup | Schema version and the list of notes; topics and retrieval are derived |

## Verification

All **12 engine tests** passed, including duplicate detection, backup validation, line citations, irrelevant-query rejection, and link checks. The offline bundle also passed syntax and parity checks. Browser smoke tests verified search, opening a citation, note capture, topic grouping, health checks, and persistence after reload. This is a functional prototype, not a privacy audit or a measured search-quality benchmark.

## Workflow

1. Capture a source or quick log, or import up to 20 Markdown or plain-text files per selection. Use comma-separated tags and `[[Note title]]` links.
2. Browse the original text in Library. Edit tags separately so source wording and line numbers don't change.
3. Use Explore to find matching passages. Select a citation to jump to its source line.
4. Use Topics to browse the generated wiki and Health to find unresolved links, untagged notes and isolated notes.
5. Export a versioned JSON backup or generate a Markdown wiki. A JSON restore replaces the current notebook only after you confirm.

## Design

```text
Capture / import -> validate + deduplicate -> browser localStorage (versioned JSON)
                                            -> tag index and resolved note links
Question -> normalize tokens -> weight rare terms -> rank passages -> original source / line
```

The ranker combines matching terms, local line context, title/tag evidence, and coverage. It applies a small hand-written synonym map, keeps at most two passages per document, and returns no answer when it finds no evidence. It is not semantic search or an LLM. The demo compares no models and does not claim general Q&A accuracy.

## Run and test

Open `dist/index.html` in a browser, or serve `dist/` with a local static server. Use the same browser and origin each time for persistence. No install, network dependency, or API key is required.

Run engine tests with `node --test engine.test.cjs`. Validate single-file build parity with `node verify.cjs`. The application JS is bundled inline so a saved HTML copy works offline.

## Limits and next steps

Up to 120 notes and 24,000 characters per note. Browser storage is not encrypted by this app and doesn't sync devices. Use JSON exports for backups. Browser quota and private browsing can affect persistence. Import supports text and Markdown only; no PDFs, connector sync, or generated summaries. Future work could add a larger local database, optional on-device semantic search and a verified evaluation set for source ranking.

<details>
<summary>Archive · Previous interface and walkthrough</summary>

These earlier screenshots come from the running app with fictional seed notes. No real meetings, credentials, or company information are shown.

### Find and verify a decision

Ask “What did we decide about onboarding?” Explore returns passages from the source notebook. Open a citation to jump to its original line.

![Threadleaf evidence search with the fictional onboarding decision and clickable source citations](docs/demo-search.jpg)

### Organize a topic wiki

The topic view groups notes by tags instead of copying or changing source text. Related notes can also be connected with `[[Note title]]` links.

![Threadleaf topic pages generated from the starter notebook](docs/demo-topics.jpg)

### Spot gaps before trusting the wiki

The Health view catches links without an unambiguous target, notes without tags, and notes isolated from the rest of the wiki.

![Threadleaf health view showing an unresolved link and an isolated note](docs/demo-health.jpg)

</details>
