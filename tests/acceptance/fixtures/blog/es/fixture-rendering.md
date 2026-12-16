---
title: Fixture de renderizado
description: Artículo de ejemplo para validar la estructura del blog.
pubDate: 2026-12-08
lang: es
translationKey: fixture-rendering
tags: [delivery]
---

Este es un artículo de ejemplo. Se reemplazará por contenido real. La configuración vive en `astro.config.mjs`.

## Qué mido

Lee [el blog](/blog/).

```ts
// Tiempo de entrega en días
const leadTime = 4;
const unit = 'días';
```

```text
tiempo de entrega: de 9 a 4 días
```

```
pnpm build
```

| Métrica                   | `2025` | `2026` | Fuente (`deployLog`)              |
| :------------------------ | -----: | -----: | :-------------------------------- |
| Tiempo de entrega en días |    `9` |    `4` | Registro de despliegues de `2026` |
| Despliegues por semana    |    `3` |   `12` | Registro de despliegues de `2026` |

| Semana      | `1` | `2` | `3` | `4` | `5` | `6` | `7` |  `8` |  `9` |
| :---------- | --: | --: | --: | --: | --: | --: | --: | ---: | ---: |
| Despliegues | `3` | `5` | `4` | `6` | `8` | `7` | `9` | `12` | `11` |

| Tema     | Dónde leer más           |
| :------- | :----------------------- |
| Entrega  | Más en [el blog](/blog/) |
| Métricas | Este artículo            |
