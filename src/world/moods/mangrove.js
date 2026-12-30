// Mangrove : reflets, contre-jours, lumière des marées.
export default {
  predawn: { top: '#1c2f5e', mid: '#6d7fa8', low: '#d3a396', sun: '#dfe4ee', light: '#c9b4c4', power: 1.62, dir: [0.55, 0.2, -0.75], hemi: ['#93a6d6', '#5c5a58', 1.33], fog: '#8f97b0', near: 14, far: 125, clouds: 0.5, stars: 0.35,
    grade: { expo: 1.3, sat: 0.9, lo: '#e6ecff', haze: 0.6 } },
  ebb: { top: '#5b95bd', mid: '#c4d8d2', low: '#ffe2b0', sun: '#ffe0a6', light: '#ffe4b8', power: 3.77, dir: [0.6, 0.4, -0.62], hemi: ['#c2dbe4', '#7d7a5a', 1.2], fog: '#d5d6bf', near: 22, far: 150, clouds: 0.45,
    grade: { hi: '#fff8e6', haze: 0.8, rays: 0.4 } },
  silver: { top: '#4a93c9', mid: '#b9dbe4', low: '#f4efdc', sun: '#fffbe6', light: '#fff4dc', power: 4.28, dir: [0.35, 0.72, -0.5], hemi: ['#c6e0ee', '#8f8468', 1.22], fog: '#d3e0de', near: 45, far: 260, clouds: 0.7,
    grade: { hi: '#fffdf4', haze: 0.5, rays: 0.25 } },
  tamarin: { top: '#3f7fae', mid: '#e7cfa0', low: '#ffdf9e', sun: '#ffd68a', light: '#ffdca4', power: 3.99, dir: [-0.72, 0.38, -0.35], hemi: ['#bcd6e2', '#94805a', 1.17], fog: '#e4d3a8', near: 28, far: 190, clouds: 0.55,
    grade: { hi: '#fff5e0', haze: 0.9, rays: 0.4 } },
  moonwater: { top: '#070f26', mid: '#17304c', low: '#3c5f70', sun: '#c4d8ea', light: '#a4c2ea', power: 1.8, dir: [0.5, 0.5, -0.45], hemi: ['#6f8fd6', '#33404f', 1.21], fog: '#142a38', near: 12, far: 95, clouds: 0.3, stars: 1,
    grade: { expo: 1.55, sat: 0.86, lo: '#deeaff', hi: '#f0f6ff', haze: 0.3, bloom: 0.6, vig: 0.32 } },
};
