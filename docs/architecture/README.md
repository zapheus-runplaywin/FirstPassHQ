# Architecture diagrams

Pictures of how FirstPass HQ is put together, kept next to the [specs](../specs/README.md) they follow. GitHub shows the diagrams in each page.

| Start here | What it shows | How it is kept |
| --- | --- | --- |
| [System design](system.md) | Six pictures: the whole system, inside a club's project, how a request is let in, from a merge to a phone, game day, and how the documents fit. | Drawn by hand. The check fails when a workflow or edge function isn't named in it. |
| [The data model, by area](data-model/README.md) | Every table, grouped into areas, one page each (the page itself gives the counts): a diagram, what each table holds, how the app reaches it, and what happens to its rows when a person's account is deleted. | Drawn by `scripts/build-data-model.py` from a database built from the migrations. Never edited. |
| [What runs where](inventory.md) | Every workflow, edge function, storage bucket and timed job. | Drawn by the same script. |
| [Flaws found, 5 December 2026](review-2026-12-05.md) | What drawing them turned up, in priority order. | A dated review. Not updated. |

## Why they are built this way

Matt asked (5 December 2026) for diagrams to keep the data model and the system design in his head, and the best way to build them and keep them up to date. Three ways were weighed:

1. **A drawing tool or a one-off picture.** Best looking on day one. Wrong within a week: 195 migrations landed in the first two months, and nothing tells anyone the picture is stale.
2. **Diagrams as text in the repository, drawn by hand.** They sit next to the specs, change in the same pull request and show on GitHub. But well over a hundred tables by hand is slow and drifts quietly.
3. **Diagrams as text, with the data model drawn from the database and a check on every branch.** The database is the one thing that can't be wrong about itself, so the script reads it and writes the pictures; a table that changes without its picture fails the branch, like a test.

This folder is the third. The data model is generated, because it is large and exact. The system design is drawn by hand, because what matters there is what to leave out, and a check makes sure every workflow and edge function is at least named in it. A page for reading on a phone or tablet is built from the same files with `tools/architecture/build-page.py`.

## Keeping them up to date

Rule DOC-9 in [docs-and-pdfs.md](../specs/docs-and-pdfs.md).

- **A pull request that adds or changes a table** runs `scripts/build-data-model.py` (it needs a local Postgres 16, like `scripts/run-sql-tests.sh`) and commits what it writes. A new table first goes into its area in [`data-model.json`](data-model.json) with one line on what it holds; a new id column with no enforced link goes into `unenforced_links` there, or gets a foreign key.
- **A pull request that adds a workflow, an edge function, a storage bucket or a timed job** also adds it to the picture it belongs in on [system.md](system.md).
- **The "Tests" workflow runs `scripts/build-data-model.py --check`** on every push, and fails the branch when any of that was missed. It says what to do.
- **Two pull requests that both change tables** will collide in a generated file. Merge main into the branch and run the script again; never fix a generated file by hand.
- Only tables, columns, links and read rules are drawn. Functions are left out on purpose: there are over 800, they change in most pull requests, and the specs already name the ones that carry each rule.
