# SEÑAS CONECTA · Lengua de señas

Aplicación local e interactiva para explorar el alfabeto español, números y vocabulario visual. Solo utiliza HTML, CSS, JavaScript, JSON y almacenamiento local del navegador.

## Ejecutar con Live Server

1. Abre esta carpeta en Visual Studio Code.
2. Instala la extensión **Live Server** si aún no está instalada.
3. Haz clic derecho en `index.html` y selecciona **Open with Live Server**.
4. La aplicación carga sus datos JSON desde `data/`; no la abras como archivo `file://`.

No requiere dependencias, cuentas, claves, servicios externos ni conexión a API.

## Secciones

- **Inicio:** acceso rápido al buscador y las secciones.
- **Alfabeto:** las 27 letras, incluida la Ñ, con filtro y ficha individual.
- **Números:** muestra únicamente los números del 0 al 100 que tienen una imagen disponible; permite filtrar por rango y buscar.
- **Palabras:** muestra las 40 palabras de las dos láminas de vocabulario, en su orden original. La lista aparece al abrir la sección; escribir filtra coincidencias y borrar la búsqueda restaura las 40. Selecciona una palabra para ver únicamente su imagen y el control de favoritos; la búsqueda no distingue mayúsculas ni tildes.
- **Juegos:** ¿Qué palabra es? y Completa la palabra. Ambos usan ilustraciones educativas SVG locales relacionadas con cada respuesta, no representaciones de señas. Las respuestas correctas e incorrectas tienen sonidos distintos; al acertar caen estrellas. Cada partida nueva evita las palabras de la ronda anterior cuando hay suficientes palabras disponibles.
- **Mis favoritos:** guarda y elimina letras, números y palabras.

## Imágenes y procedencia

Las imágenes de referencia y los recursos validados se distinguen en las tarjetas. La variante y procedencia de las láminas compartidas no están confirmadas; por ello, no se presentan como universales.

Las cuatro láminas originales y sus 88 recortes están en `assets/referencias-lengua-senas/`: 27 letras, 21 referencias numéricas (incluido el ejemplo compuesto 37) y 40 palabras. Los números sin imagen no aparecen en la cuadrícula. Los recortes de referencia no se utilizan en los juegos.

Las carpetas para añadir imágenes con fuente y variante identificadas están en:

- `assets/alfabeto/README.txt`
- `assets/numeros/README.txt`
- `assets/vocabulario/README.txt`

Para imágenes del alfabeto o los números, guarda la imagen local en su carpeta y añade una entrada a `data/recursos-verificados.json`, por ejemplo:

```json
{
  "letters": {
    "A": { "image": "assets/alfabeto/a.png", "verified": true }
  },
  "numbers": {
    "0": { "image": "assets/numeros/0.png", "verified": true }
  }
}
```

Usa `verified: true` solo después de comprobar la fuente, la variante y los permisos de uso. Para las palabras, edita `data/vocabulario.json` con una ruta local `assets/vocabulario/...` y marca `verified: true` únicamente después de la validación. Desde la ficha también se puede seleccionar una imagen PNG, JPG o WebP de hasta 1 MB; se guarda en `localStorage`. Las imágenes añadidas sin verificar no se usan en juegos.

## Datos locales

Las imágenes locales seleccionadas, favoritos y puntuaciones se guardan en `localStorage` del navegador actual. No se transmiten a ningún servidor. Si el almacenamiento está lleno, la interfaz informa que el guardado falló.
