// Tsingy : calcaire en plein soleil, fentes sombres.
export default {
  foot: { top: '#3f86c0', mid: '#b9d8dc', low: '#f3e6c2', sun: '#fff2cc', light: '#fff0cf', power: 4.21, dir: [0.42, 0.62, 0.62], hemi: ['#c2dbe8', '#8c7c5a', 1.14], fog: '#ccd8cc', near: 40, far: 260, clouds: 0.6,
    grade: { haze: 0.5, rays: 0.2 } },
  canyon: { top: '#4f93c6', mid: '#bcdbe2', low: '#eef0dc', sun: '#fff4d0', light: '#ffeec2', power: 4.93, dir: [0.34, 0.9, -0.24], hemi: ['#d3dde0', '#8a8064', 1.43], fog: '#a5b3ad', near: 9, far: 70, clouds: 0.45,
    grade: { expo: 1.05, hi: '#fffaea', lo: '#e9efff', haze: 0.7, rays: 0.7, vig: 0.28 } },
  heights: { top: '#3a7fc0', mid: '#b9d7e2', low: '#f6e6c6', sun: '#ffe9c0', light: '#ffe2ae', power: 4.64, dir: [-0.66, 0.5, 0.34], hemi: ['#bdd4e6', '#7c7460', 0.91], fog: '#d6d9cc', near: 36, far: 330, clouds: 0.6,
    grade: { hi: '#fff8e8', haze: 0.6, rays: 0.25 } },
  cave: { top: '#3a5a74', mid: '#5f7f8e', low: '#8fa29c', sun: '#ffe2b0', light: '#ffdca0', power: 4.08, dir: [0.1, 0.98, 0.12], hemi: ['#6f8fae', '#3a3430', 0.2], fog: '#06080b', near: 5, far: 40, clouds: 0.2,
    grade: { expo: 1.5, sat: 0.9, haze: 0, bloom: 0.6, vig: 0.4, rays: 0.4 } },
  lateday: { top: '#4a7db4', mid: '#f0cf9e', low: '#ffe0a4', sun: '#ffcf84', light: '#ffd79c', power: 4.21, dir: [-0.62, 0.36, 0.66], hemi: ['#c0d0e0', '#94785a', 1.09], fog: '#e2cba0', near: 36, far: 250, clouds: 0.5,
    grade: { hi: '#fff3dc', haze: 1, rays: 0.4 } },
  batdusk: { top: '#232a5e', mid: '#b75d74', low: '#ffb064', sun: '#ff9446', light: '#ffb27c', power: 2.75, dir: [-0.86, 0.16, 0.42], hemi: ['#a9a2d4', '#7a5e68', 0.94], fog: '#a8647a', near: 40, far: 320, clouds: 0.6, stars: 0.2,
    grade: { expo: 1.2, hi: '#ffeede', lo: '#e6e4ff', haze: 1.1, rays: 0.4 } },
};
