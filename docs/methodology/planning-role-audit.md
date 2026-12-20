# Auditoría de roles en Planificación V2

## Dependencias actuales

| Área | Dependencia y efecto |
| --- | --- |
| Prescripción y mesociclo | `planning-config.ts` mantiene plantillas con ramas distintas para principal, auxiliar y accesorio. `app/page.tsx` busca primero la prescripción histórica del rol y del bloque de planificación, y después la plantilla compatible con la fase y el objetivo. `prescriptionBlockId` indica el mesociclo de origen. |
| Validación y tipo | `session-prescription.ts` establece qué datos, incluido el rol, exige cada bloque de fuerza. Activación no exige rol. Cardio usa método, zona y estructura propios. La modalidad mixta tiene su recorrido existente. |
| Descansos | Cambiar el rol puede refrescar el descanso automático. `session-rest-defaults.ts` conserva el descanso personalizado, incluido cero, y toma los descansos entre ejercicios o rondas a partir de los descansos efectivos. El grupo no necesita conocer el rol. |
| Agrupaciones y biblioteca | La agrupación usa identificadores, orden, bloque, pertenencia y descansos. La biblioteca aporta ejercicio, variante, patrón, material y modo de ejecución. Las plantillas pueden asignar un rol de inicio, así que hay que adaptar su carga junto con el selector. |
| Edición y duplicación | La edición hidrata rol, procedencia, mesociclo y descanso guardado. Las plantillas guardan esas propiedades. Las copias conservan la prescripción efectiva y eliminan el vínculo a la guía o al slot cuando pasan a ser sesiones independientes. |
| Ejecución, resultados e historial | El deportista ejecuta series, repeticiones, carga, intensidad y descansos de la prescripción guardada. El registro y el historial comparan por identificadores, grupos y bloques. La revisión de planes antiguos sigue consultando los slots y valores guardados por rol. Sus datos no se deben recalcular. |

Auxiliar y accesorio pueden coexistir en Complementario y llevar plantillas distintas. También puede haber un rol histórico que no coincide con el bloque actual. El bloque y el objetivo, por sí solos, no permiten recuperar cuál eligió el entrenador para esos registros.

## Propuesta para una intervención posterior

1. Crear un único resolutor de contexto para fuerza. Para nuevas recomendaciones, usar bloque de sesión, tipo, objetivo y fase. Activación usa sus propias reglas, Principal usa la referencia principal y Complementario usa una única referencia aprobada. Acordar qué volumen y descanso usar cuando las plantillas antiguas distinguen entre auxiliar y accesorio.
2. Eliminar el selector en el editor una vez que la carga de plantillas, la restauración de defaults y la validación usen ese resolutor. Un registro antiguo conserva su rol y sus valores. Solo una acción explícita de reaplicar la recomendación los actualiza.
3. Mantener el contrato de descansos. Descanso personalizado o histórico intacto, incluido cero. Recalcular los descansos automáticos de grupos solo cuando se modifican sus miembros o el descanso efectivo del que dependen. Mantener los overrides del grupo.
4. Mantener los campos históricos y su lectura en el guardado, las copias y el historial. No inferir el rol antiguo a partir de la sección de Biblioteca ni reescribir datos ya ejecutados.

### Pruebas necesarias

- Tabla de bloque, modalidad, objetivo y fase, con y sin una recomendación existente.
- Guardado de ejercicios principales nuevos sin selector y restauración de la recomendación explícita.
- Edición y duplicación de complementarios antiguos con roles auxiliar y accesorio, ambos con prescripciones distintas.
- Descanso personalizado igual a cero, descanso automático con cambio de bloque y descansos de grupos con overrides.
- Carga de plantillas, agrupación, cambios de variante, ejecución, registro de resultados e historial con los mismos valores efectivos.
- Sesiones libres, vinculadas, de cardio y mixtas.

## Decisiones de cardio que afectan a la compatibilidad

La zona R del periodo de trabajo y la zona de recuperación son campos independientes. El catálogo de métodos contiene varias zonas por método. Sus alternativas se ofrecen como selección única. Los métodos de competición que documentan ritmo de competición sin zona R conservan esa referencia cualitativa. Las zonas Z1–Z5 históricas permanecen en la comparación de registros compatible, sin convertirlas a zonas R. Carrera usa las referencias VAM, FC y FC de reserva del catálogo. Ciclismo usa, entre otras, PAM y potencia MLSS. Natación conserva la referencia de ritmo por 100 m y carece de tabla específica de porcentajes. Los valores RPE de las tablas de carrera y ciclismo corresponden a Borg 6–20. El RPE global y los campos históricos 0–10 se mantienen como CR10.

La plantilla usa los campos exactos del catálogo. Los rangos, las intensidades sin datos individuales y los ejemplos quedan en Información del método. La progresión histórica compara duración, distancia, zonas Z cuando proceden y esfuerzo global. El registro de cardio ya admite intervalos, intensidad y recuperación realizados como anotaciones. La prescripción permite series de intervalos homogéneos y pausas entre series. Los bloques con distintos trabajos, el cronometraje por repetición y la comparación automática de intervalos quedan pendientes de un modelo específico.
