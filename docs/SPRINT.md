# JAR at the GSoC and Open Source Sprint

**GDG on Campus VTU Belagavi · 17 to 19 December 2026**

Maintainer: Prakul S. Hiremath, R&D lead, AOE Private Limited, Belagavi.

This page is for people joining the sprint. Read [SCOPE.md](../SCOPE.md) and [CONTRIBUTING.md](../CONTRIBUTING.md) too. They are short.

## What you would be working on

JAR is a real tool with real users ahead of it. Phycologists and people running algae production will open it, and the first one who finds a wrong number will say so loudly. That is the bar. It is also the interesting part: there is a correct answer, and you can check whether you got it.

The project is live at [jar.aliensonearth.in](https://jar.aliensonearth.in). Whatever you merge goes there.

## Two ways in

**Explorer track.** Open to everyone, no selection. Pick anything labelled `good first issue`, fork, open a pull request. Documentation, accessibility, a test case, a layout fix on a phone, a wrong number you found. All of it counts and all of it gets reviewed.

**Contributor track.** Four to five people. Selected, and then working with me directly on the parts that matter, past the sprint if it goes well.

## How the contributor track is picked

Not by how many pull requests you open. Four things, in this order:

1. **Ideation.** You saw something nobody asked you to see. An issue you opened that was actually a problem. A question in a discussion that changed what we build. Spotting that a number is wrong, and saying why, outranks closing three typo issues.
2. **Contribution skill.** The pull request does one thing, has a test, and the description tells me what was wrong and how you know it is fixed now. I should not have to run it to believe it.
3. **Focus.** You finished what you claimed. One issue carried through beats four started.
4. **Clarity.** You can explain your change to someone who does not write code. Half of this project is an interface for people who grow algae, not programmers.
5. **Deployment.** You can get it running and show it working, not just push code and hope.

If you want to be considered, say so in the pull request description. One line is enough.

## The screening task

There is one issue labelled `screening-task`. It is deliberately open ended and there is no single right answer. It asks you to find something wrong, unclear or missing in JAR, and to say what you would do about it.

You do not have to write any code to answer it. A good written answer gets further than a mediocre patch.

## Timetable

| When | What |
|---|---|
| Thu 17 Dec, 4 to 8 PM | Kickoff and project showcase. JAR is presented. Read the repo, claim issues. |
| Fri 18 Dec, 10 AM | Contribution day opens. Claim an issue by commenting on it. |
| Fri 18 Dec, 3 to 5 PM | Review window. I am on the issues. |
| Fri 18 Dec, 7 to 9 PM | Second review window. |
| Fri 18 Dec, 9 PM | Last time to open a new pull request. |
| Fri 18 Dec, 10 PM | Merge cutoff. |
| Sat 19 Dec, from 10 AM | Demos, offline. Show what you merged. |

## Ground rules for the sprint

- Comment on an issue before you start. If it is claimed and quiet for 24 hours, it is free.
- One issue at a time.
- A pull request that does not pass `node --test` will not be reviewed until it does.
- Opening an issue that turns out to be a real bug counts for more than a small patch. Hunting for wrong numbers is a legitimate way to spend the whole day.
- Nothing from the "Out of scope" list in [SCOPE.md](../SCOPE.md) can be merged, however good it is.

## Getting it running

```bash
git clone https://github.com/prakulhiremath/jar
cd jar
python3 -m http.server 8080      # then open http://localhost:8080/web/
node --test                # Node 18 or newer
```

No npm install. No build. If either of those commands fails on a clean clone, that is a bug and you should open an issue about it.
