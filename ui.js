import GUI from 'lil-gui';
import { params, PARAMETER_AWAL, PRESET_KAMERA, PRESET_WAKTU } from './state.js';

export function createSidePanel(callbacks) {
  const gui = new GUI({ title: 'Atur Parameter Grafis', width: 290 });

  // 01 / Kamera
  const fCam = gui.addFolder('01 / Kamera');
  fCam.add(params, 'azimuth', -180, 180, 1).name('Rotasi horizontal').listen().onChange(callbacks.onCameraSlider);
  fCam.add(params, 'elevation', 7, 82, 1).name('Elevasi').listen().onChange(callbacks.onCameraSlider);
  fCam.add(params, 'distance', 26, 105, 1).name('Jarak kamera').listen().onChange(callbacks.onCameraSlider);
  fCam.add(params, 'projection', { Perspektif: 'perspective', Ortografis: 'ortho' })
    .name('Jenis proyeksi')
    .listen()
    .onChange(callbacks.onProjectionChange);

  // 02 / Suasana
  const fMood = gui.addFolder('02 / Suasana');
  fMood.add(params, 'timeOfDay', 0, 24, 0.25).name('Waktu (jam)').listen();
  const timeActions = {};
  for (const [label, hour] of Object.entries(PRESET_WAKTU)) {
    timeActions[label] = () => { params.timeOfDay = hour; };
    fMood.add(timeActions, label);
  }
  fMood.add(params, 'animate').name('Animasi air & perahu').listen();
  fMood.add(params, 'autoOrbit').name('Rotasi kamera otomatis').listen();
  fMood.add(params, 'wireframe').name('Mode wireframe').listen().onChange(callbacks.onWireframeChange);
  fMood.add(params, 'reflection').name('Refleksi air').listen().onChange(callbacks.onReflectionChange);
  fMood.add(params, 'showAxes').name('Tampilkan sumbu XYZ').listen().onChange(callbacks.onAxesChange);

  // 03 / Sudut Pandang
  const fViews = gui.addFolder('03 / Sudut Pandang');
  const viewActions = {};
  for (const [label, preset] of Object.entries(PRESET_KAMERA)) {
    viewActions[label] = () => {
      Object.assign(params, preset);
      callbacks.onCameraSlider();
    };
    fViews.add(viewActions, label);
  }

  // 04 / Transformasi Perahu
  const fBoat = gui.addFolder('04 / Transformasi Perahu');
  fBoat.add(params, 'boatRotY', -180, 180, 1).name('Rotasi Y perahu').listen();
  fBoat.add(params, 'boatScale', 0.5, 1.5, 0.05).name('Skala perahu').listen();
  fBoat.add(params, 'boatTransX', -4, 4, 0.25).name('Translasi X perahu').listen();

  // Actions
  const actions = {
    Reset: () => {
      Object.assign(params, PARAMETER_AWAL);
      callbacks.onReset();
    },
    'Simpan PNG': callbacks.onExportPNG,
  };
  gui.add(actions, 'Reset');
  gui.add(actions, 'Simpan PNG');

  return gui;
}