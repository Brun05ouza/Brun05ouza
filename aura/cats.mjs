// Carrega os gatos de aura/cats/*.json. Cada letra é uma cor da paleta e "." é transparente.
// Camadas com id (pupils, lids) ficam separadas para o CSS dos componentes animar.
import { readFileSync } from 'node:fs';
import { Grid } from './pixel.mjs';

export function loadCat(name) {
  const { width, height, palette, layers } = JSON.parse(
    readFileSync(new URL(`./cats/${name}.json`, import.meta.url), 'utf-8'),
  );
  return {
    width,
    height,
    layers: layers.map(({ id, rows }) => {
      const grid = new Grid(width, height);
      rows.forEach((row, y) => [...row].forEach((key, x) => key !== '.' && grid.set(x, y, palette[key])));
      return { id, grid };
    }),
  };
}
