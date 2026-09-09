# Rúbrica de auditoría

Lee esto cuando estés puntuando candidatos y necesites un criterio consistente. Cada señal se
puntúa de 0 a 3 sobre el `SKILL.md` real, nunca sobre lo que dice un artículo.

---

## 1. Disparo (peso alto)

Determina si la skill llegará a activarse alguna vez. Una skill que nunca se dispara tiene
calidad efectiva cero, por bueno que sea su contenido.

| Nota | Cómo se ve |
|---|---|
| **3** | El `description` dice qué hace, en qué situaciones concretas usarla, con frases que un usuario diría de verdad, **y** qué casos quedan fuera ("no la uses para X, eso es Y"). |
| **2** | Cubre qué hace y cuándo usarla, pero no delimita el borde con skills vecinas. |
| **1** | Describe la capacidad sin contexto de uso: *"Herramienta para trabajar con bases de datos"*. |
| **0** | Una etiqueta temática: *"Testing skill"*, *"Security"*. |

La exclusión explícita es lo que más distingue a un autor que ha probado su skill de uno que la
escribió de una sentada. Cuesta escribirla y solo aparece cuando alguien vio la skill dispararse
donde no debía.

---

## 2. Sustancia (peso alto)

Distingue instrucciones de un volcado de prompt.

| Nota | Cómo se ve |
|---|---|
| **3** | Pasos accionables en orden, con criterios de decisión, formato de salida definido y explicación del *porqué* de las reglas importantes. |
| **2** | Pasos claros pero sin criterios: dice qué hacer, no cómo decidir entre opciones. |
| **1** | Buenas prácticas genéricas que un modelo competente ya aplica sin que se las digan. |
| **0** | Tono motivacional, listas de adjetivos, promesas de excelencia. Cero verbos accionables. |

**Prueba rápida:** si al quitar la skill el resultado sería el mismo, la skill no aporta. Mucho
material publicado es exactamente eso — un recordatorio de sentido común con formato de skill.

---

## 3. Recursos (peso medio)

Lo que separa una skill de un párrafo.

| Nota | Cómo se ve |
|---|---|
| **3** | Trae `scripts/` que ejecutan trabajo determinista, o `references/` con documentación real que no cabe en el cuerpo. |
| **2** | Tiene plantillas, ejemplos concretos de entrada y salida, o rúbricas. |
| **1** | Solo `SKILL.md`, pero denso y bien organizado. |
| **0** | Solo `SKILL.md`, corto y genérico. |

Un 1 no descalifica: hay skills excelentes de un solo archivo. Un 0 combinado con sustancia baja
sí descalifica.

---

## 4. Mantenimiento (peso medio)

| Nota | Cómo se ve |
|---|---|
| **3** | Commits en los últimos 2 meses, issues con respuesta del mantenedor. |
| **2** | Actividad en los últimos 6 meses. |
| **1** | Más de 6 meses parado pero el contenido no depende de APIs que cambian. |
| **0** | Abandonado **y** depende de una API o un formato que ya cambió. |

Contexto: el formato Agent Skills es reciente y cambia. Una skill de hace un año puede usar
convenciones muertas. Contrasta lo que veas con cómo están escritas las skills que ya funcionan
en el sistema del usuario.

---

## 5. Encaje (veto)

No suma: multiplica. Se evalúa contra el perfil leído del `CLAUDE.md` global.

| Nota | Cómo se ve |
|---|---|
| **3** | Ataca un problema que el usuario tiene ahora mismo, verificable en sus proyectos o en su perfil. |
| **2** | Encaja con su stack, sin urgencia. |
| **1** | Adyacente: le podría servir algún día. |
| **0** | Otro stack, otro lenguaje, otra nube, otro tipo de trabajo. **Descarta, aunque la skill sea impecable.** |

Ejemplo real: seis skills de despliegue en SageMaker bien escritas puntúan 0 de encaje para
alguien que despliega en Azure. No se mencionan como "quizá algún día"; se descartan.

---

## Cómo convertir las notas en veredicto

No hagas una media aritmética — las señales no son intercambiables.

- **Encaje 0** → descartada, sin más discusión.
- **Disparo 0** o **Sustancia 0** → descartada. Nunca se activará, o no aporta nada al activarse.
- **Disparo ≥2, Sustancia ≥2 y Encaje ≥2** → recomendada.
- Todo lo demás → menciónala en una línea con su reserva concreta, sin recomendarla.

Cuando dos candidatos se solapan, recomienda uno solo y di por qué ganó. Dos skills que hacen lo
mismo con criterios distintos es peor que ninguna: compiten por dispararse y sus instrucciones
pueden contradecirse.

---

## Comprobaciones útiles

Con el CLI `gh` instalado, estas dan datos verificables en vez de páginas raspadas:

```bash
gh search repos "SKILL.md" --limit 20 --json fullName,description,stargazersCount,updatedAt
gh api repos/{owner}/{repo} --jq '{pushed:.pushed_at, issues:.open_issues_count, archived:.archived}'
gh api repos/{owner}/{repo}/contents/{ruta}/SKILL.md --jq '.content' | base64 -d
```

Sin `gh`, usa WebFetch sobre la URL raw del archivo:
`https://raw.githubusercontent.com/{owner}/{repo}/main/{ruta}/SKILL.md`

Si ninguna de las dos vías funciona, el candidato va a **Sin verificar**. No lo recomiendes
apoyándote en lo que diga un blog sobre él.
