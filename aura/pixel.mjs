// Mini rasterizador: desenha formas numa grade e devolve um <path> por cor.
// Tudo aqui trabalha em "células"; quem usa decide o tamanho da célula em px.

export class Grid {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cells = new Array(width * height).fill(null);
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.cells[y * this.width + x];
  }

  set(x, y, color) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.cells[y * this.width + x] = color;
  }

  rect(x, y, w, h, color) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, color);
    return this;
  }

  // `where` limita a pintura às células que já têm uma dessas cores.
  paint(inside, color, where) {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (where && !where.includes(this.get(x, y))) continue;
        if (inside(x + 0.5, y + 0.5)) this.set(x, y, color);
      }
    }
    return this;
  }

  ellipse(cx, cy, rx, ry, color, { power = 2, where } = {}) {
    return this.paint(
      (x, y) => Math.abs((x - cx) / rx) ** power + Math.abs((y - cy) / ry) ** power <= 1,
      color,
      where,
    );
  }

  // Junta células vizinhas da mesma cor em retângulos para o SVG ficar pequeno.
  paths() {
    const used = new Uint8Array(this.cells.length);
    const byColor = new Map();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const color = this.get(x, y);
        if (!color || used[y * this.width + x]) continue;
        const free = (i, j) => this.get(i, j) === color && !used[j * this.width + i];
        let w = 1;
        while (free(x + w, y)) w++;
        let h = 1;
        const rowIsFree = (j) => {
          for (let i = x; i < x + w; i++) if (!free(i, j)) return false;
          return true;
        };
        while (rowIsFree(y + h)) h++;
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) used[j * this.width + i] = 1;
        byColor.set(color, (byColor.get(color) ?? '') + `M${x} ${y}h${w}v${h}h-${w}z`);
      }
    }
    return [...byColor].map(([fill, d]) => ({ fill, d }));
  }
}
