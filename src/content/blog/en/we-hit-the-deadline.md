---
title: We hit the deadline. DORA would have shown the rest
description: Hitting the date tells you nothing about the quality of what shipped or how much had to be redone. DORA's deployment rework rate does give you that signal.
pubDate: 2026-12-29
lang: en
translationKey: cumplimos-el-plazo
tags: [delivery, dora]
---

If you run a tech org, the question you probably hear most in a project review is: did we hit the date? It's a fair question. The problem is when it's the only one. Knowing whether you made the date, and how much got shipped, tells you nothing about the quality of what shipped, how much had to be redone, or whether the team is getting better over time.

## A case: all green on the report

I've lived this. Projects that landed on the committed date and, as soon as the client started using the system, showed bugs and edge cases nobody had covered. Then came paying down the tech debt we took on to make the date.

The root cause came before the first line of code. The business specs weren't fully there when we started, and some vague definitions were simply assumed. Once we went live, what was missing showed up.

On the status report, all green. Deadline met.

## What DORA would have shown

[DORA's guide](https://dora.dev/guides/dora-metrics/) has a metric that would have raised the flag: deployment rework rate. It's the share of deployments that weren't planned and went out to fix a production incident. It's the newest one: it was added in 2024, as the [history of the metrics](https://dora.dev/guides/dora-metrics/history/) explains.

In a case like mine, that signal would have shown up early, because many deployments after go-live were fixing things that were supposedly done. What makes it useful is where it points. Not at the team, but at how we specify and estimate: a high rework rate asks for better specs before work starts, or a hard look at how deadlines get set.

One caveat: DORA only counts unplanned deployments. Bugs that surface when the client uses the system count. Tech debt paid down later as planned work doesn't.

## The five metrics, in plain words

The guide splits them into two groups.

**Throughput**, how fast change flows:

- **Change lead time:** how long a change takes from commit to production.
- **Deployment frequency:** how often changes reach production.
- **Failed deployment recovery time:** how long it takes to get back to normal when a deployment fails and needs immediate intervention.

**Instability**, how much breaks:

- **Change fail rate:** the share of deployments that need immediate intervention, usually a rollback or a hotfix.
- **Deployment rework rate:** the share of deployments that weren't planned and went out to fix a production incident.

Read them together. The guide warns against looking at a single metric, and reminds you that speed and stability aren't a trade-off: the best-performing teams do well on all five.

## They're not for comparing people

If you lead several teams, the temptation is to build a ranking. The guide says these metrics are measured per application or service, that comparing very different systems is misleading, and that the goal is to improve against yourself over time, not to compete with other teams.

The same happens when they become a target. If the rule is "everyone must deploy daily", teams learn to game the number and the metric stops telling you anything. That's Goodhart's law, and the guide cites it.

## The other extreme: refining without shipping

The opposite happens too: teams with no pressure that refine and refine and ship nothing. DORA shows that as well, in deployment frequency: if almost nothing reaches production, something's off. Change lead time doesn't always catch it, because it starts counting at the commit and that refining happens earlier. The point isn't to watch only the date, it's to watch the balance.

## A question for your next review

You don't need a dashboard with all five to start. In your next project review, next to "did we hit the date?", add one more question:

> How many of last month's deployments were fixing something we'd already delivered?

No new tool needed, just count. That number opens the conversation about specs and estimates, which in my case was where the real problem was.

If you want to go further, the guide suggests taking a baseline, for example with the [DORA Quick Check](https://dora.dev/quickcheck/), picking the biggest constraint with the team, and improving one at a time.

Besides the date, what do you look at in your project reviews?
