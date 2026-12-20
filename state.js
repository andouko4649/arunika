export const PARAMETER_AWAL = {
    // 01 / Kamera
    azimuth: 8,
    elevation: 15,
    distance: 48,
    projection: 'perspective', // 'perspective' | 'ortho'

    // 02 / Suasana
    timeOfDay: 8.25,
    animate: true,
    autoOrbit: false,
    wireframe: false,
    reflection: true,
    showAxes: false,

    // 04 / Transformasi Perahu
    boatRotY: 15,
    boatScale: 1.0,
    boatTransX: 0.0,
}

export const params = { ...PARAMETER_AWAL }

export const PRESET_KAMERA = {
    danau: { azimuth: 8, elevation: 15, distance: 48 },
    udara: { azimuth: 22, elevation: 65, distance: 78 },
    kabin: { azimuth: -24, elevation: 15, distance: 36 },
    panorama: { azimuth: 0, elevation: 12, distance: 74 },
}

export const PRESET_WAKTU = {
    pagi: 8.25,
    siang: 12.0,
    sore: 17.5,
    malam: 22.0,
}