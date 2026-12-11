# SEÑAS CONECTA · Lengua de señas

Aplicación local e interactiva para explorar el alfabeto español, números y vocabulario visual. Utiliza HTML, CSS, JavaScript, JSON y almacenamiento del navegador.

## Ejecutar con Live Server

1. Abre esta carpeta en Visual Studio Code.
2. Instala la extensión **Live Server** si aún no está instalada.
3. Haz clic derecho en `index.html` y selecciona **Open with Live Server**.
4. La aplicación carga sus datos JSON desde `data/`; no la abras como archivo `file://`.

No requiere instalación, cuentas, claves, servicios externos ni conexión a API.

## Secciones

- **Inicio:** es la página que se abre al entrar. La ilustración cálida compartida cubre el fondo completo, detrás de la bienvenida y las secciones de acceso.
- **Alfabeto, Números, Palabras, Juegos y Mis favoritos:** conservan su estructura y muestran el fondo estrellado compartido detrás del contenido.
- **Alfabeto:** las 27 letras, incluida la Ñ, con filtro y ficha individual.
- **Números:** muestra únicamente los números del 0 al 100 que tienen una imagen disponible; permite filtrar por rango y buscar.
- **Palabras:** muestra las 40 palabras en su orden original, cada una con el recorte de su tarjeta de texto como miniatura (no es una imagen de seña). La lista aparece al abrir la sección; escribir filtra coincidencias y borrar la búsqueda restaura las 40. Selecciona una para abrir su ficha con la imagen de referencia y el control de favoritos; la búsqueda no distingue mayúsculas ni tildes.
- **Voz:** cuando se selecciona una letra, número o palabra, la API de voz del navegador pronuncia su nombre en español. En los juegos lee una instrucción breve al inicio de cada reto y, después, las preguntas y respuestas con mensajes motivadores. No se reproduce automáticamente al abrir la página; si hay voces españolas disponibles, se prioriza una voz femenina cuando el navegador permite identificarla.
- **Juegos:** ¿Qué palabra es? y Completa la palabra. Ambos usan ilustraciones educativas SVG locales relacionadas con cada respuesta, no representaciones de señas. Las respuestas correctas e incorrectas tienen sonidos distintos; al acertar caen estrellas. Cada partida nueva evita las palabras de la ronda anterior cuando hay suficientes palabras disponibles.
- **Mis favoritos:** guarda y elimina letras, números y palabras.

## Imágenes y procedencia

Las tarjetas muestran las imágenes sin etiquetas repetidas de estado. La información de validación se conserva en los datos locales para evitar presentar las referencias como universales. Las miniaturas de Palabras son recortes de las tarjetas de texto, no representaciones de señas.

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
