export type Tile = { fraction: number; perRow: number };

// Divide as fotos, na ordem em que vieram, em linhas de altura parecida.
// Cada foto mantém a proporção original e toda linha ocupa a largura inteira.
export function justify(ratios: number[], target: number): Tile[] {
  const n = ratios.length;
  const cost: number[] = [0, ...Array(n).fill(Infinity)];
  const from: number[] = Array(n + 1).fill(0);

  for (let end = 1; end <= n; end++) {
    let sum = 0;
    for (let start = end - 1; start >= 0 && end - start <= 6; start--) {
      sum += ratios[start];
      // Compara pela altura da linha: uma linha com poucas fotos fica alta demais
      const c = cost[start] + (target / sum - 1) ** 2 + (sum / target - 1) ** 2;
      if (c < cost[end]) {
        cost[end] = c;
        from[end] = start;
      }
    }
  }

  const tiles: Tile[] = Array(n);
  for (let end = n; end > 0; end = from[end]) {
    const start = from[end];
    const sum = ratios.slice(start, end).reduce((a, r) => a + r, 0);
    // Uma foto vertical sozinha na linha não precisa ocupar a tela toda
    const width = Math.max(sum, target * 0.6);
    for (let i = start; i < end; i++) {
      tiles[i] = { fraction: ratios[i] / width, perRow: end - start };
    }
  }
  return tiles;
}
