---
title: AI won't speed up your delivery if you don't look at the whole flow
description: AI makes writing code faster, but software doesn't reach production any sooner while the bottlenecks stay in design and validation.
pubDate: 2026-12-17
lang: en
translationKey: la-ia-no-acelera-tu-delivery
tags: [delivery, ai]
---

With assistants and agents, writing code got much faster. There are more pull requests and more tasks closed (if you don't believe me, ask the poor folks at GitHub). But that doesn't mean software reaches production any sooner.

## More PRs isn't more delivery

The [2026 Faros AI report](https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways) looked at 22,000 developers across more than 4,000 teams: teams with high AI adoption complete 66% more epics and their PR merge rate goes up 16.2%, but median time in review goes up 441.5% (code review and testing) and [deployments per week drop 11.7%](https://www.faros.ai/research/ai-acceleration-whiplash). And incidents per PR go up 242.7%.

The [2025 DORA report](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report), its latest study, lands somewhere similar: AI doesn't fix a team, it amplifies what's already there. AI adoption is now linked to higher throughput, but it still has a negative relationship with stability.

## The bottleneck moved to the ends

What I see as an engineering manager: the bottleneck moved. If writing code is no longer the slow part, the slow part became everything around it.

That's what I see in my teams. Code generation got faster, but the bottlenecks are still there, because of how the flow is structured. At the start, when the tech lead/architect designs the solution before anyone writes a line. And at the end, in validation: the developer's own and QA's. AI sped up the middle stretch, and the change still waits at both ends.

## Measuring it with DORA

So before counting how many PRs AI produces, the [DORA metrics](https://dora.dev/guides/dora-metrics/) become the more interesting ones for the analysis:

- **Change lead time:** from commit to production.
- **Deployment frequency.**
- **Change fail rate.**
- **Deployment rework rate:** the new one, unplanned deployments to fix a production incident.
- **Failed deployment recovery time.**

Just one detail: DORA's lead time starts at the commit, so design time doesn't show up there. To see it, it's worth also measuring from when a story is picked up to the first commit.

## What I'd do differently

On design, it depends a lot on the project's context. Something I keep seeing in my teams: first, classify each feature's complexity. That way you don't fall into a habit of spec-driven development, writing documentation for documentation's sake on every feature. In a healthy, well-documented project, design can be handed to AI too, with the tech lead as a validation check.

On QA, AI can help as well: generating better, more robust tests that give you confidence in what it delivers, even letting it behave like a user of the platform/app.

But underneath it all is trust. Part of a leader's job is engaging the team so they trust what AI delivers more, working on how the agents work, the harness and the validations.

AI pays off when it improves the whole path to production, not just the part where code gets written.

Which delivery metric changed for your team since you started using AI? Or are you not measuring it yet?
