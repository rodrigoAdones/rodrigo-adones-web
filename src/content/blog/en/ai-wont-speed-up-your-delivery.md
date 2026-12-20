---
title: AI won't speed up your delivery if you don't look at the whole flow
description: AI makes writing code faster, but software doesn't reach production any sooner while the bottlenecks stay in design and validation.
pubDate: 2026-12-17
updatedDate: 2026-12-20
lang: en
translationKey: la-ia-no-acelera-tu-delivery
tags: [delivery, ai]
---

With assistants and agents, writing code got much faster. There are more pull requests and more tasks closed (if you don't believe me, look at how the GitHub team is suffering). But that doesn't mean software reaches production any sooner.

## More PRs isn't more delivery

The [2026 Faros AI report](https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways) looked at 22,000 developers across more than 4,000 teams: teams with high AI adoption complete 66% more epics and their PR merge rate goes up 16.2%, but median time in review goes up 441.5% (code review and testing) and [deployments per week drop 11.7%](https://www.faros.ai/research/ai-acceleration-whiplash). And incidents per PR go up 242.7%.

The [2025 DORA report](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report), its latest study, lands somewhere similar: AI doesn't fix a team, it amplifies what's already there. AI adoption is now linked to higher throughput, but it still has a negative relationship with stability.

## The bottleneck moved to the ends

What I see as an engineering manager: the bottleneck moved. If writing code is no longer the slow part, the slow part became everything around it.

That's what I see in my teams. Code generation got faster, but the bottlenecks are still there, because of how the flow is structured. At the start, when the solution is designed, before anyone writes a line. And at the end, in validation: the developer's own and QA's. AI sped up the middle stretch, and the change still waits at both ends.

## Measuring it with DORA

So before counting how many PRs AI produces, the [DORA metrics](https://dora.dev/guides/dora-metrics/) become the more interesting ones for the analysis:

- **Change lead time:** from commit to production.
- **Deployment frequency.**
- **Change fail rate.**
- **Deployment rework rate:** the new one, unplanned deployments to fix a production incident.
- **Failed deployment recovery time.**

Just one detail: DORA's lead time starts at the commit, so design time doesn't show up there. To see it, it's worth also measuring from when a story is picked up to the first commit.

## What I'd do differently

It's not about rushing off to build and burning tokens. Planning is essential, but I'd start by classifying the complexity of each new piece of work and approaching it in its own context. The industry has no silver bullets, and each case has to be handled on its own terms: not SDD (spec-driven development) for everything, nor indiscriminate vibe coding. Some requirements will need more planning time and some less, and the simplest ones can be solved by an agent on its own.

On validation, AI can generate better and more robust tests every time, tests that give you confidence in what's being delivered, and even behave like a user of the platform/app.

But to get there, there's a matter of trust. Part of a leader's job is getting the team to trust what AI delivers. I'm not talking about blind trust, but about working on the agents, the guardrails and the validations, so the team can keep control over the quality of what gets delivered.

AI pays off when it improves the whole path to production, not just the part where code gets written.

Which delivery metric changed for your team since you started using AI? Or are you not measuring it yet?
