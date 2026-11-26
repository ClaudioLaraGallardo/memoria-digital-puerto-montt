# Memoria Digital Puerto Montt

Prototipo de la propuesta **"Puerto Montt: Plataforma de patrimonio digital y realidad aumentada"** del CRTIC – Plataforma Sur, para la Corporación Cultural y la Municipalidad de Puerto Montt.

El proyecto tiene dos partes:

| Ruta | Qué es |
|---|---|
| `/` | Sitio de la propuesta: la bahía en 3D, los cinco hitos con visor interactivo, componentes, ciclo de crecimiento, etapas, resultados y la demo integrada. |
| `/app/` | App demo: mapa de hitos, fichas con guía por voz, modelos 3D, realidad aumentada, desafíos e insignias. |

## Realidad aumentada

La app tiene tres modos de visualización:

- **3D**: modelo que se gira con el dedo y se acerca pellizcando. Funciona en cualquier navegador.
- **Cámara**: el modelo aparece sobre la imagen de la cámara trasera y queda anclado frente a ti gracias al giroscopio. Funciona en iPhone y Android.
- **RA en el suelo**: WebXR con detección de superficies, para poner el hito sobre el suelo real. Solo aparece en los dispositivos compatibles (Chrome en Android con ARCore).

La cámara y el giroscopio solo funcionan con **HTTPS**, así que hay que probarlos en el sitio publicado en Vercel (o con `localhost`).

## Cinco hitos del piloto

1. Monte Verde: los orígenes de nuestra historia
2. Hito Cero: el comienzo de la Carretera Austral
3. Isla Tenglo: identidad, territorio y cultura
4. Casco histórico: la ciudad y sus transformaciones
5. Puerto Montt: una historia que nos conecta

Los textos, preguntas y modelos están en `js/data.js` y `js/models.js`. **Son contenidos de muestra** y deben validarse con la Corporación Cultural y personas que conocen la historia local.

## Estructura

```
index.html            Sitio de la propuesta
app/index.html        App demo
css/                  Estilos del sitio y de la app
js/data.js            Contenidos de los hitos (textos, guía, preguntas)
js/models.js          Modelos 3D low-poly de los hitos y de la bahía
js/landing.js         Escenas e interacciones del sitio
js/app.js             Lógica de la app, modos de RA, desafíos
vendor/three.module.js three.js r160
```

No necesita compilación: son archivos estáticos.

## Probar en local

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

## Publicar en Vercel

1. Sube este repositorio a GitHub.
2. En [vercel.com/new](https://vercel.com/new), importa el repositorio.
3. Framework preset: **Other**. Sin comando de build. Directorio de salida: la raíz.
4. Deploy. Cada `git push` vuelve a publicar.

## Cómo agregar un hito nuevo

1. Agrega una entrada en `HITOS` dentro de `js/data.js` (nombre, texto, guía, partes, preguntas y posición en el mapa en %).
2. Agrega su modelo en `buildHito()` dentro de `js/models.js`, con tres partes (`parts[0..2]`).

Más adelante, estos son los pasos que podrían seguir mentores y estudiantes para sumar sus propios contenidos, con revisión antes de publicarlos.
