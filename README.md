# Portfolio de diseño de objeto — Mario García Peralta

Sitio estático en HTML, CSS y JavaScript (sin dependencias ni paso de compilación), en español.
Versión de diseño de objeto del portfolio (base: `mgpportolio`), con los textos del Readymag en español y sus dos versiones: computadora y celular.

Estado: los cuatro proyectos están cargados. Las fechas de Raíces de Vida, Ondo y Lumexor dicen "FECHA" hasta tenerlas.

## Estructura

```
index.html                         Inicio
about/index.html                   Sobre mí
contact/index.html                 Contacto
projects/index.html                Proyectos
projects/raices-de-vida/          Raíces de Vida
projects/color-lux/                Color Lux
projects/ondo/                     Ondo
projects/lumexor/                  Lumexor
assets/css/style.css               Estilos comunes
assets/js/main.js                  Slideshows, menú del celular, visor de imágenes, animación con el scroll
assets/img/                        Imágenes (WebP)
assets/video/                      Videos (MP4)
```

## Cómo funciona el diseño

Igual que en Readymag, cada página está dibujada sobre un lienzo fijo que se escala con el ancho de la ventana:

- **Computadora** (768 px o más): lienzo de 1024 px dentro de un ancho de 1092 px.
- **Celular** (menos de 768 px): lienzo de 320 px.

Todas las medidas están escritas como `calc(N * var(--u))`, donde `--u` equivale a un píxel del diseño.
La posición de cada elemento está en el `<style>` de cada página: el bloque `@media (min-width:768px)` es la versión de computadora y el bloque `@media (max-width:767px)` es la de celular.

## Editar textos

Los textos están directamente en el HTML de cada página. Buscá la frase y cambiala.
Si un texto nuevo es bastante más largo, puede que no entre en su caja: revisalo en las dos versiones.

## Ver el sitio en tu computadora

```bash
python3 -m http.server 4173
```

Después abrí http://localhost:4173

## Publicar con GitHub y Vercel

1. Creá un repositorio nuevo en GitHub (por ejemplo `portfolio`).
2. Dentro de esta carpeta:
   ```bash
   git init
   git add .
   git commit -m "Portfolio de diseño de objeto"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/portfolio.git
   git push -u origin main
   ```
3. En https://vercel.com → **Add New… → Project** → importá el repositorio.
   - Framework Preset: **Other**
   - Build Command: vacío
   - Output Directory: vacío (la raíz)
4. **Deploy**. Cada `git push` vuelve a publicar el sitio automáticamente.
