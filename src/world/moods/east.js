// Route et forêt de l'Est : lumière filtrée, humidité, ombres profondes.
export default {
  road: { top: '#4f93c8', mid: '#b6d8e2', low: '#f1e6c4', sun: '#fff3d2', light: '#fff0d4', power: 4.06, dir: [0.4, 0.7, 0.55], hemi: ['#b9d6ea', '#8a7a55', 1.18], fog: '#cfdccf', near: 60, far: 420, clouds: 0.75,
    grade: { haze: 0.5, rays: 0.2 } },
  forest: { top: '#7fb0a8', mid: '#c9dcae', low: '#eef0c2', sun: '#fff6cf', light: '#fff0c0', power: 3.92, dir: [0.45, 0.8, 0.3], hemi: ['#bfe0c4', '#4a5a34', 1.14], fog: '#a9c4a0', near: 7, far: 92, clouds: 0.3,
    grade: { expo: 1.15, sat: 0.94, hi: '#fffbe6', lo: '#e9f4ee', haze: 0.9, rays: 0.8, vig: 0.3 } },
};
