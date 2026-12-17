---
title: Rendering fixture
description: Sample post to validate the blog structure.
pubDate: 2026-12-08
lang: en
translationKey: fixture-rendering
tags: [delivery]
---

This is a sample post. It will be replaced with real content. The configuration lives in `astro.config.mjs`.

## What I measure

Read [the blog](/en/blog/).

```ts
// Lead time in days
const leadTime = 4;
const unit = 'days';
```

```plaintext
lead time: from 9 to 4 days
```

```
pnpm build
```

| Metric            | `2025` | `2026` | Source (`deployLog`)  |
| :---------------- | -----: | -----: | :-------------------- |
| Lead time in days |    `9` |    `4` | Deploy log for `2026` |
| Deploys per week  |    `3` |   `12` | Deploy log for `2026` |

| Week    | `1` | `2` | `3` | `4` | `5` | `6` | `7` |  `8` |  `9` |
| :------ | --: | --: | --: | --: | --: | --: | --: | ---: | ---: |
| Deploys | `3` | `5` | `4` | `6` | `8` | `7` | `9` | `12` | `11` |

| Topic    | Where to read more            |
| :------- | :---------------------------- |
| Delivery | More on [the blog](/en/blog/) |
| Metrics  | This post                     |
