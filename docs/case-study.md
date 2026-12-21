# Threadleaf

[Repository guide](../README.md) · [All projects](https://github.com/RevianThomas06/data-analytics-portfolio)

**Find a decision and the line where it was made**

I built an offline notebook that searches within a selected topic and links each match to the original line. Readers can open the note, inspect the surrounding text and save the passages with their citations. A health check flags broken links.

Offline search · Local storage · JavaScript

## How can I find the original wording of a decision without uploading my notes?

Tracing a decision back to the exact line in a note.

## Project tour

Application screenshots.

### Evidence search

A question about onboarding returns matching passages. Each result names its note and points to the original line.

[![Evidence search](workspace.jpg)](workspace.jpg)

### Topic pages

The notebook groups related material into browsable topics. A topic can narrow the search before matching passages are ranked.

[![Topic pages](topic-pages.jpg)](topic-pages.jpg)

### Notebook health

Unresolved links, missing tags and isolated notes give the writer a practical editing list as the collection grows.

[![Notebook health](notebook-health.jpg)](notebook-health.jpg)

## Capture and connect

I built an offline notebook for situations where a team remembers a decision but has forgotten which meeting contains it. A writer can add a note, import Markdown, use tags and connect one note to another. The browser builds the topic view from those connections.

## Keeping the wording intact

With a topic selected, the search narrows the eligible notes first. It then ranks matching passages and displays the source title and line. Opening a result lets the reader inspect the surrounding text. The export preserves quoted passages and their locations, so the evidence can travel with a decision summary.

## Where the design helps

A broad search for onboarding may find both a proposal and a later decision. Reading the original line and following its links helps separate the two. The health view surfaces references that no longer point to one clear target, reducing the risk of following an ambiguous citation.

## Storage and inspiration

The notebook uses local browser storage, so a device change requires an exported backup. JSON preserves the notebook and Markdown makes it readable elsewhere. Arjun Selvam’s SecondBrain inspired the workflow. I wrote Threadleaf independently and used fictional notes for the demonstration.

## Inspiration

[Arjun Selvam’s SecondBrain](https://github.com/arjunitdev/SecondBrain) inspired the project. Threadleaf has its own implementation and fictional notebook.
