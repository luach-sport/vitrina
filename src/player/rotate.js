// A screen hung sideways: turn the whole picture 90 / 180 / 270 degrees.
export function applyRotation(el, deg) {
  deg = [0, 90, 180, 270].includes(+deg) ? +deg : 0;
  const side = deg === 90 || deg === 270;
  Object.assign(el.style, side
    ? { width: '100vh', height: '100vw', transform: `translate(-50%, -50%) rotate(${deg}deg)`, left: '50%', top: '50%' }
    : { width: '100vw', height: '100vh', transform: deg ? 'rotate(180deg)' : '', left: '0', top: '0' });
}
