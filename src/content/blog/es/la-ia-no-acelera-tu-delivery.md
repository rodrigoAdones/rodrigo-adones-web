---
title: La IA no acelera tu delivery si no miras el flujo completo
description: Con IA se escribe código más rápido, pero el software no llega antes a producción si los cuellos de botella siguen en el diseño y la validación.
pubDate: 2026-12-16
updatedDate: 2026-12-17
lang: es
translationKey: la-ia-no-acelera-tu-delivery
tags: [delivery, ia]
---

Con asistentes y agentes, escribir código se volvió mucho más rápido. Hay más pull requests y más tareas cerradas (si no creen, pregúntenle a los pobres de GitHub). Pero eso no significa que el software llegue antes a producción.

## Más PRs no es más delivery

El [reporte 2026 de Faros AI](https://www.faros.ai/blog/ai-acceleration-whiplash-takeaways) analizó a 22.000 desarrolladores en más de 4.000 equipos: en los equipos con alta adopción de IA se completan 66% más epics y la tasa de merge de PRs sube 16,2%, pero el tiempo mediano en revisión sube 441,5% (code review y testing) y los [despliegues por semana bajan 11,7%](https://www.faros.ai/research/ai-acceleration-whiplash). Y los incidentes por PR suben 242,7%.

El [reporte DORA 2025](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report), su último estudio, llega a algo parecido: la IA no arregla un equipo, amplifica lo que ya hay. La adopción de IA ya se relaciona con más throughput, pero sigue teniendo una relación negativa con la estabilidad.

## El cuello de botella se movió a las puntas

Lo que veo como engineering manager: el cuello de botella se movió. Si escribir código ya no es lo lento, lo lento pasó a ser todo lo que lo rodea.

Es lo que veo en mis equipos. La generación de código se aceleró, pero los cuellos de botella siguen ahí, por cómo está estructurado el flujo. Al inicio, cuando el tech lead/arquitecto diseña la solución antes de que alguien escriba una línea. Y al final, en la validación: la del propio desarrollador y la de QA. La IA hizo más rápido el tramo del medio, y el cambio igual espera en las puntas.

## Cómo medirlo con DORA

Por eso, antes de contar cuántos PRs genera la IA, las [métricas DORA](https://dora.dev/guides/dora-metrics/) se vuelven más interesantes al momento del análisis:

- **Lead time del cambio:** desde el commit hasta producción.
- **Frecuencia de despliegue.**
- **Tasa de fallo de cambios.**
- **Tasa de retrabajo de despliegues:** la métrica nueva, despliegues no planificados para arreglar un incidente.
- **Tiempo de recuperación de un despliegue fallido.**

Solo un detalle: el lead time de DORA empieza en el commit, así que el tiempo de diseño no aparece ahí. Para verlo, conviene medir también desde que se toma una historia hasta el primer commit.

## Qué haría distinto

En el diseño, depende mucho del contexto del proyecto. Algo que vengo viendo en mis equipos: antes que nada, hay que clasificar la complejidad de cada feature. Así no se cae en un vicio del spec driven development, de generar documentación por documentación para todo. En un proyecto sano y bien documentado, el diseño también se puede delegar en la IA, y el tech lead queda como un check de validación.

En QA, la IA también puede apoyar: generar tests mejores y más robustos, que den seguridad sobre lo que está entregando, incluso dejar que se comporte como un usuario de la plataforma/app.

Pero debajo de todo hay un tema de confianza. Parte del trabajo del líder es involucrar al equipo para que confíe más en lo que entrega la IA, trabajando sobre el funcionamiento de los agentes, el harness y las validaciones.

La IA rinde cuando mejora todo el camino hasta producción, no solo la parte de escribir código.

¿Qué métrica de delivery les cambió desde que su equipo usa IA? ¿O todavía no lo están midiendo?
