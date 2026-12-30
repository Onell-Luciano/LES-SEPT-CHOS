// Toamasina : lumière tropicale franche, averse, soleil après la pluie, nuit au port.
export default {
  coast: { top: '#2f86c9', mid: '#9fd6e8', low: '#f3ecd0', sun: '#fff2cf', light: '#fff0d0', power: 4.35, dir: [0.62, 0.62, -0.3], hemi: ['#bfe0f2', '#a08a68', 1.22], fog: '#cfe2dc', near: 60, far: 420, clouds: 0.62,
    grade: { hi: '#fffaf0', haze: 0.45, rays: 0.15 } },
  storm: { top: '#56666f', mid: '#8b9b9f', low: '#b3bdb9', sun: '#8b9797', light: '#c9d6d8', power: 0.94, dir: [0.3, 0.85, -0.3], hemi: ['#aebfc6', '#6a675c', 1.76], fog: '#93a3a5', near: 12, far: 120, clouds: 1.3,
    grade: { expo: 1.2, sat: 0.82, hi: '#f4faff', lo: '#eef4ff', haze: 0.1, bloom: 0.25 } },
  after: { top: '#3f7fb8', mid: '#f2c79a', low: '#ffe3a6', sun: '#ffcf80', light: '#ffd9a0', power: 4.21, dir: [-0.3, 0.3, -0.9], hemi: ['#b9d3ea', '#a07a58', 1.14], fog: '#f0d3a6', near: 50, far: 380, clouds: 0.75,
    grade: { expo: 1.05, hi: '#fff3dd', lo: '#eef1ff', haze: 1.1, rays: 0.4 } },
  night: { top: '#0b1430', mid: '#1d3156', low: '#3f5674', sun: '#9fb8d8', light: '#a9c0ee', power: 1.62, dir: [0.45, 0.55, -0.6], hemi: ['#7f9ad0', '#4c5262', 1.43], fog: '#20304a', near: 25, far: 230, clouds: 0.4, stars: 0.8,
    grade: { expo: 1.5, sat: 0.86, hi: '#f2f6ff', lo: '#e2ebff', haze: 0.3, bloom: 0.6, vig: 0.32 } },
};
