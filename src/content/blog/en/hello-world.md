---
title: Hello, world
description: Sample post to validate the blog structure.
pubDate: 2026-12-08
lang: en
translationKey: hola-mundo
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

| Metric            | Before | After | Source                |
| :---------------- | -----: | ----: | :-------------------- |
| Lead time in days |    `9` |   `4` | Deploy log for `2026` |
| Deploys per week  |    `3` |  `12` | Deploy log for `2026` |
