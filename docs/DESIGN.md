# Diseño de Pedacito de Pueblo

Fuente: el diseño aprobado por Facu ("Cabañas: diseño de la web", canvas de Claude). Esta guía lo baja a variables CSS y reglas
para que `web/` lo aplique igual. **No se inventan colores, tipografías, sombras ni radios fuera de lo que dice acá.**
Si hace falta algo nuevo, se agrega primero a este archivo (PR que toca solo `docs/`).

**Idea:** hotel boutique en un pueblo. Mucho aire, fotos grandes, títulos en serif elegante, tonos arena, oliva y madera.
Sin precios ni formularios de reserva: el botón principal siempre es "Consultar por WhatsApp".

## Variables CSS

Van en `:root` de `web/src/styles.css` (un solo lugar). Todo el CSS usa `var(--...)`, nunca el hex directo.

```css
:root {
  /* Colores */
  --color-fondo: #F5EFE6;          /* arena: fondo de toda la web */
  --color-tinta: #2A241D;          /* texto principal y botón oscuro */
  --color-texto-suave: #6B5F52;    /* párrafos, leyendas */
  --color-acento: #7A4E31;         /* madera: botones, eyebrows, links */
  --color-sobre-acento: #FFFFFF;   /* texto sobre el acento */
  --color-oliva: #3A4636;          /* bloques oscuros ("Cómo reservar") y fondo de la foto principal */
  --color-oliva-texto: #DCE2D6;    /* párrafos sobre oliva */
  --color-oliva-detalle: #D8C7A8;  /* números 01 02 03 sobre oliva */
  --color-panel: #E9DFCE;          /* tarjetas grandes: calendario, footer */
  --color-libre: #FBF7F0;          /* día libre */
  --color-libre-borde: #D9CFBE;
  --color-ocupado: #E3D9C9;        /* día ocupado */
  --color-ocupado-texto: #5F5448;
  --color-foto-1: #CBD2C2;         /* fondo mientras no hay foto (verde claro) */
  --color-foto-2: #D9CFBE;         /* fondo mientras no hay foto (arena) */
  --color-velo: rgba(20, 24, 18, 0.45); /* velo oscuro sobre la foto principal */

  /* Tipografías */
  --fuente-titulo: 'Cormorant Garamond', Georgia, serif;
  --fuente-texto: 'Inter', system-ui, sans-serif;

  /* Radios */
  --radio-boton: 999px;   /* botones y chips: píldora */
  --radio-bloque: 28px;   /* hero, panel del calendario, footer, bloque oliva */
  --radio-foto: 24px;     /* fotos y tarjetas */
  --radio-dia: 12px;      /* cada día del calendario */

  /* Espaciado (múltiplos de 4) */
  --espacio-1: 8px;
  --espacio-2: 16px;
  --espacio-3: 24px;
  --espacio-4: 32px;
  --espacio-5: 48px;
  --espacio-6: 64px;
  --espacio-7: 96px;
  --espacio-8: 120px;
}
```

**Acento:** el diseño lo deja cambiable entre madera `#7A4E31` (el elegido), verde `#4F6B45` y azul `#2F4A5C`. Se usa `--color-acento`
en todos lados, así cambiarlo es tocar una sola línea. Los tres pasan contraste con texto blanco.

**Contrastes revisados** (mínimo 4,5:1 para texto): tinta sobre arena 13,4; texto suave sobre arena 5,4 y sobre panel 4,7;
acento sobre arena 6,2 y sobre panel 5,4; blanco sobre acento 7,1; oliva-texto sobre oliva 7,5; ocupado-texto sobre ocupado 5,3.

## Tipografía

Se cargan Cormorant Garamond (400, 500, 600) e Inter (400, 500, 600) con `font-display: swap` y `preconnect`.
Solo esos pesos: no se agregan más (velocidad).

| Uso | Fuente | Escritorio | Celular (375px) |
|---|---|---|---|
| `h1` del hero | título, 500 | 88px / 1,02 | `clamp`, aprox. 44px / 1,05 |
| `h2` de sección | título, 500 | 52–56px / 1,1 | aprox. 36px / 1,1 |
| `h3` de tarjeta (lugar, cabaña) | título, 500 | 44px / 1,1 | aprox. 32px |
| Logo "Pedacito de Pueblo" | título, 600, espaciado 0,02em | 30px | 24px |
| Eyebrow (rótulo chico sobre el título) | texto, 600, MAYÚSCULAS, espaciado 0,18em, color acento | 13px | 12px |
| Párrafo | texto, 400, color suave | 17–19px / 1,6–1,7 | 16px / 1,6 |
| Botón | texto, 600 | 16px | 16px |
| Número grande "01 02 03" | título | 56px | 44px |

Un solo `h1` por página. Los títulos usan `text-wrap: balance`.

## Layout

- Fondo de toda la web: `--color-fondo`. Ancho máximo del contenido: **1280px**, centrado.
- Márgenes laterales: 64px en escritorio, 20px en celular. Entre secciones grandes: 100–120px en escritorio, 64px en celular.
- Los bloques "grandes" (hero, "Cómo reservar", footer) van **separados 24px de los bordes** y con `--radio-bloque`: se ven como tarjetas flotando.
- Las secciones se acomodan con flex y `flex-wrap`: dos columnas en escritorio, una en celular. Puntos de corte: 640px y 1024px.
- **Mobile first.** Todo tiene que verse bien a 375px de ancho, sin scroll horizontal. Tamaño mínimo de toque: 44×44px.

## Componentes

**Botón principal (acento):** píldora, fondo `--color-acento`, texto `--color-sobre-acento`, padding 18px 36px (12px 24px en el header), 600.
Es el "Consultar por WhatsApp".
**Botón claro (sobre foto):** fondo blanco, texto tinta. **Botón contorno (sobre foto):** borde 1px blanco, texto blanco.
**Botón oscuro (footer):** fondo tinta, texto blanco.
Hover: oscurecer el fondo un 8% (sin sombras). Foco con teclado: contorno 2px del color acento con 3px de separación. Nunca se quita el contorno de foco.
Animación: solo `opacity` y `transform`, 150–200ms, y se apaga con `prefers-reduced-motion`.

**Link de texto:** color acento, 600, con una línea inferior de 1px en el mismo color ("Ver cabañas y disponibilidad").

**Header:** logo a la izquierda, navegación a la derecha (Los lugares, Disponibilidad, Cómo reservar) y el botón de WhatsApp. En celular la navegación pasa a un menú simple y el botón de WhatsApp sigue visible.

**Hero:** tarjeta de 680px de alto mínimo (520px en celular), foto de fondo con el velo `--color-velo`, contenido abajo a la izquierda:
eyebrow "San Gregorio de Polanco · Uruguay" en color claro, `h1`, párrafo y dos botones (claro y contorno). Mientras no hay foto, el fondo es `--color-oliva`.

**Tarjeta de lugar:** foto 4:3 con `--radio-foto`, eyebrow, `h3`, párrafo y link. Sin borde ni sombra: lo que la separa del fondo es el aire.
**Tarjeta de cabaña:** igual que la de lugar, más una línea con capacidad, dormitorios y baños (texto 15px, color suave). Sin precio.

**Foto:** siempre con `width`, `height` y `alt` en español, `object-fit: cover`. Mientras no hay foto se muestra un fondo `--color-foto-1` o `--color-foto-2` con el texto de qué foto va ahí.

**Calendario de disponibilidad:** panel `--color-panel` con `--radio-bloque` y padding 32px (20px en celular). Arriba: nombre de la cabaña en `h3` y mes en 600.
Grilla de 7 columnas (Lun a Dom, rótulos en MAYÚSCULAS 12px). Cada día: alto 48px (44px en celular), `--radio-dia`, número centrado.
- **Libre:** fondo `--color-libre`, texto tinta, 500.
- **Ocupado:** fondo `--color-ocupado`, texto `--color-ocupado-texto`, tachado, con texto oculto "Ocupado:" para lectores de pantalla. No se puede elegir.
- **Elegido (rango):** fondo `--color-acento`, texto blanco; los días de entre medio con el acento al 18% sobre el panel.
- El día de salida de una reserva ya cuenta como libre para entrar (regla de fechas del proyecto).
- No se puede elegir un rango que incluya un día ocupado.
- Leyenda abajo: cuadradito "Libre" y cuadradito "Ocupado".
El color nunca es la única señal: lo ocupado además va tachado.

**Bloque "Cómo reservar":** tarjeta `--color-oliva` con `--radio-bloque`, padding 96px 64px (56px 24px en celular), `h2` blanco y tres columnas con número 56px en `--color-oliva-detalle`, título 20px blanco 600 y texto `--color-oliva-texto`.

**Footer:** tarjeta `--color-panel`, nombre en título 32px, dirección y teléfono (15px) y botón oscuro de WhatsApp.

## Panel del admin (el tío, desde el celular)

El mockup solo cubre la web pública, así que acá se fija cómo se extiende **con las mismas variables**:
- Un solo estilo para todo: mismo fondo arena, mismas tipografías y mismos botones.
- Una sola columna, pensado para 375px. Botones de 48px de alto como mínimo y a todo el ancho.
- Navegación abajo (agenda, bloquear, lugares), no en un menú escondido.
- Agenda por cabaña, con las mismas celdas del calendario público, pero tocando un día se abre el detalle.
- Cartel de confirmación antes de cancelar una reserva; la acción de cancelar usa el botón oscuro, no un rojo nuevo. Los errores se muestran con `<ErrorAlert />` (si hace falta un color de error, se define primero acá).
- El panel lleva `noindex` y no carga las tipografías de más.

## Qué no hacer

- No usar gradientes, sombras ni vidrio/blur: el estilo es plano, limpio y cálido.
- No poner precios, "reservar ahora" con formulario, ni medios de pago.
- No usar íconos de librerías pesadas: SVG sueltos y solo los necesarios (WhatsApp, flecha, menú, cerrar).
- No mezclar el verde oliva como fondo de página: solo en bloques y en el hero sin foto.
- Los textos que ve el usuario van en español de Uruguay, con voseo ("Elegí tus fechas", "Escribinos").
