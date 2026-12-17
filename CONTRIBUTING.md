# Contributing

Thanks for looking. This is a small project with a strict rule about correctness, and otherwise a low barrier to entry.

## Before anything

Read [SCOPE.md](SCOPE.md). It takes two minutes and tells you which ideas can be merged.

## How to contribute

1. **Find an issue.** Issues labelled `good first issue` need no prior knowledge of the codebase. Issues labelled `chemistry` need you to be careful.
2. **Claim it.** Comment on the issue saying you are taking it. One issue per person at a time. If an issue has been claimed and nothing has happened for 24 hours, it is free again.
3. **Fork, branch, work.** Branch names like `fix/hydrate-parsing` or `add/f2-silicate-note`.
4. **Test.** `node --test` must pass. If you touched `src/chem.js`, add a case.
5. **Open a pull request.** Fill in the template. Link the issue with `Closes #12`.

## What a good pull request looks like

- It does one thing. A PR that fixes a parser bug and also restyles the footer will be sent back.
- The description says what was wrong, what you changed, and how you know it works.
- If it changes a number anywhere, it says where the new number came from. A paper, a textbook, or a hand calculation written out in the PR body. "It looked wrong" is not a source.
- No dependencies added. This project has none and is staying that way. If you think you need a library, open a discussion first.
- No build step introduced.

## Code style

There is no linter and no formatter. Match the file you are editing.

- `src/chem.js` is pure. No DOM, no imports, no side effects, no globals. Keep it that way.
- Plain ES modules. No framework, no bundler.
- Names that say what the thing is. `meanIrradiance`, not `calcMI`.
- Comments explain why, not what. The code already says what.

## Writing

The interface is read by people who grow algae, not by people who write software. Short sentences. No jargon where a plain word exists. No marketing. If a thing is uncertain, say so on the screen rather than in a footnote.

## Reporting a wrong number

This is the most valuable issue you can open. Use the "Wrong number" template and include:

- what you put in the jar
- what JAR said
- what it should be
- where your value comes from

A wrong number with a source beats ten feature requests.

## Code of conduct

Be decent. Assume the other person is trying. Disagree about the chemistry as much as you like, never about the person. Anything else and you are out, no debate.
