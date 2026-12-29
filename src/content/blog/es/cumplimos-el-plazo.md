---
title: Cumplimos el plazo. DORA habría mostrado el resto
description: Cumplir el plazo no dice nada sobre la calidad de lo entregado ni cuánto hubo que rehacer. La tasa de retrabajo de despliegues de DORA sí da esa señal.
pubDate: 2026-12-29
lang: es
translationKey: cumplimos-el-plazo
tags: [delivery, dora]
---

Si diriges un área de tecnología, probablemente la pregunta que más se escucha en una revisión de proyecto es: ¿se cumplió el plazo? Es una buena pregunta. El problema es cuando es la única. Saber si se llegó a la fecha, y cuánto se entregó, no dice nada sobre la calidad de lo entregado, cuánto hubo que rehacer ni si el equipo está mejorando en el tiempo.

## Un caso: todo verde en el reporte

Me tocó vivirlo. Proyectos que llegaron a la fecha comprometida y que, apenas el cliente empezó a usar el sistema, mostraron bugs y casos borde que nadie había cubierto. Después hubo que mitigar la deuda técnica que se acumuló para llegar.

El origen estaba antes de la primera línea de código. Las especificaciones de negocio no estaban al 100% cuando empezamos, y varias definiciones vagas se dieron por supuestas. Al salir a producción, lo que faltaba apareció.

En el reporte, todo verde. El plazo se cumplió.

## Lo que DORA habría mostrado

La [guía de DORA](https://dora.dev/guides/dora-metrics/) tiene una métrica que habría encendido la alarma: la tasa de retrabajo de despliegues. Mide qué porcentaje de los despliegues no estaba planificado y salió para arreglar un incidente en producción. Es la más nueva: entró en 2024, como cuenta la [historia de las métricas](https://dora.dev/guides/dora-metrics/history/).

En un caso como el mío, esa señal habría aparecido temprano, porque muchos despliegues después de la salida eran para corregir cosas que supuestamente ya estaban listas. Lo útil es hacia dónde apunta. No apunta al equipo, sino a cómo especificamos y estimamos: un retrabajo alto pide mejores especificaciones antes de empezar, o revisar cómo se fijan los plazos.

Una precisión: DORA cuenta solo los despliegues no planificados. Los bugs que aparecen cuando el cliente usa el sistema entran en esta métrica. La deuda técnica que se mitiga después como trabajo planificado, no.

## Las cinco métricas en simple

La guía las separa en dos grupos.

**Throughput**, qué tan rápido fluye el cambio:

- **Lead time del cambio:** cuánto tarda un cambio desde el commit hasta producción.
- **Frecuencia de despliegue:** cada cuánto llegan cambios a producción.
- **Tiempo de recuperación de un despliegue fallido:** cuánto se tarda en volver a la normalidad cuando un despliegue falla y hay que intervenir de inmediato.

**Inestabilidad**, cuánto se rompe:

- **Tasa de fallo de cambios:** qué porcentaje de despliegues necesita intervención inmediata, casi siempre un rollback o un hotfix.
- **Tasa de retrabajo de despliegues:** qué porcentaje de despliegues no estaba planificado y salió para arreglar un incidente en producción.

Hay que leerlas juntas. La guía advierte contra mirar una sola métrica, y recuerda que velocidad y estabilidad no se pelean: los equipos que mejor rinden lo hacen bien en las cinco.

## No sirven para comparar personas

Para quien dirige, la tentación es armar un ranking. La guía dice que estas métricas se miden por aplicación o servicio, que comparar sistemas muy distintos engaña, y que la meta es mejorar contra uno mismo en el tiempo, no competir con otros equipos.

Lo mismo pasa cuando se vuelven una meta. Si la regla es "todos deben desplegar a diario", el equipo aprende a jugar con el número y la métrica deja de decir algo. Es la ley de Goodhart, y la guía la cita.

## El otro extremo: refinar sin soltar

También existe el caso contrario: equipos sin presión que refinan y refinan y no sueltan nada. DORA también lo muestra, en la frecuencia de despliegue: si casi nada llega a producción, hay un problema. El lead time del cambio no siempre lo capta, porque empieza a contar en el commit y ese refinamiento ocurre antes. La idea no es mirar solo el plazo, sino el balance.

## Una pregunta para la próxima revisión

No hace falta un dashboard con las cinco para empezar. En la próxima revisión de proyecto, junto a "¿se cumplió el plazo?", agreguen otra pregunta:

> ¿Cuántos despliegues del último mes fueron para arreglar algo que ya estaba entregado?

Sin herramientas nuevas, solo contar. Ese número abre la conversación sobre especificaciones y estimaciones, que en mi caso era donde estaba el problema de fondo.

Si quieren ir más lejos, la guía propone tomar una línea base, por ejemplo con el [Quick Check de DORA](https://dora.dev/quickcheck/), elegir con el equipo la restricción más grande y mejorarla de a una a la vez.

¿Qué miran hoy en sus revisiones de proyecto, además del plazo?
