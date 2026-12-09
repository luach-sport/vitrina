// Default settings of a new screen. Every field the screen understands is listed here.
export const DEFAULT_SETTINGS = {
  name: '',
  lang: 'he',
  playing: true,
  shuffle: false,
  dur: 8,                 // seconds per picture
  frame: 'none',          // frame for new pictures
  transition: 'fade',     // fade | slide | zoom | none
  sound: false,           // video sound
  rotate: 0,              // 0 | 90 | 180 | 270 (screen hung sideways)
  clock: false,
  banner: { on: false, text: '', theme: 'gold', speed: 'mid', pos: 'bottom' },
  night: { on: false, from: '22:00', to: '07:00' },
  shabbat: { on: false, city: 'bnei-brak', before: 30, after: 10 },
  offShow: 'black',       // black | message
  offText: ''
};

export function withDefaults(s) {
  const d = DEFAULT_SETTINGS;
  s = s && typeof s === 'object' ? s : {};
  return {
    ...d, ...s,
    banner: { ...d.banner, ...(s.banner || {}) },
    night: { ...d.night, ...(s.night || {}) },
    shabbat: { ...d.shabbat, ...(s.shabbat || {}) }
  };
}
