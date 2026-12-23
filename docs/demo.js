const $ = (s) => document.querySelector(s),
  panel = $('#controls'),
  out = $('#out')
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
function field(key, label, value, options) {
  let elem = Array.isArray(options)
    ? '<select>' +
      options
        .map(
          (x) =>
            '<option ' +
            (value === x ? 'selected' : '') +
            '>' +
            esc(x) +
            '</option>',
        )
        .join('') +
      '</select>'
    : options === 'area'
      ? '<textarea maxlength="12000">' + esc(value) + '</textarea>'
      : '<input ' +
        (options
          ? 'type="range" min="' +
            options.min +
            '" max="' +
            options.max +
            '" step="' +
            (options.step || 1) +
            '"'
          : 'maxlength="90"') +
        ' value="' +
        esc(value) +
        '">'
  const el = document.createElement('label')
  el.innerHTML =
    label + (options?.min != null ? '<output></output>' : '') + elem
  panel.append(el)
  const input = el.lastElementChild
  input.id = key
  input.oninput = () => {
    if (el.querySelector('output'))
      el.querySelector('output').value = input.value
    render()
  }
  if (el.querySelector('output')) el.querySelector('output').value = input.value
}
const slider = (key, label, v, min, max, step = 1) =>
  field(key, label, v, { min, max, step })
const val = (k) => $('#' + k).value,
  num = (k) => +val(k)
const hero = (t, v) =>
  '<small>' + esc(t) + '</small><strong>' + esc(v) + '</strong>'
const bar = (label, x, max = 100, display = x) =>
  '<div class="line"><span>' +
  esc(label) +
  '</span><span>' +
  esc(display) +
  '</span></div><i><b style="width:' +
  Math.min(100, Math.max(0, (100 * x) / (max || 1))) +
  '%"></b></i>'
const button = (label, fn, host = panel) => {
  let b = document.createElement('button')
  b.textContent = label
  b.onclick = fn
  host.append(b)
  return b
}
const sum = (a) => a.reduce((x, y) => x + y, 0)
function rng(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function graph(arrays) {
  const lo = Math.min(...arrays.flat()),
    hi = Math.max(...arrays.flat())
  return (
    '<svg viewBox="0 0 500 170" role="img" aria-label="Series from first to last observation">' +
    [20, 85, 150]
      .map((y) => '<path stroke="#39505e" d="M0 ' + y + 'h500"/>')
      .join('') +
    arrays
      .map(
        (a, i) =>
          '<polyline fill="none" stroke="' +
          ['#96efd1', '#ffb684', '#9db5ff'][i] +
          '" stroke-width="3" points="' +
          a
            .map((x, j) =>
              [
                5 + (490 * j) / Math.max(1, a.length - 1),
                150 - (130 * (x - lo)) / (hi - lo || 1),
              ].join(','),
            )
            .join(' ') +
          '"/>',
      )
      .join('') +
    '</svg>'
  )
}
$('#reset').onclick = () => location.reload()

import { GestureClassifier } from './rules.js'
const classify = Object.create(GestureClassifier.prototype)
const poses = {
  'Two fingers': [1, 2],
  Fist: [],
  Point: [1],
  'Open palm': [0, 1, 2, 3, 4],
  'Thumb + index': [0, 1],
  'Thumb + pinky': [0, 4],
}
field('pose', 'Pose', 'Two fingers', Object.keys(poses))
slider('width', 'Finger spacing', 12, 6, 17)
let points
button('Export landmarks', () => download('pose.json', JSON.stringify(points)))
field('edit', 'Override preset', 'No', ['No', 'Yes'])
for (const [i, f] of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].entries())
  field('digit' + i, f, i === 1 || i === 2 ? 'Up' : 'Down', ['Up', 'Down'])
function render() {
  let pts = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.9, z: 0 })),
    lines = ''
  for (let j = 0; j < 5; j++) {
    let extended =
        val('edit') === 'Yes'
          ? val('digit' + j) === 'Up'
          : poses[val('pose')].includes(j),
      x = 0.5 + ((j - 2) * num('width')) / 100
    for (let i = 1; i <= 4; i++) {
      let k = 4 * j + i
      pts[k] = { x, y: 0.62 + (extended ? -1 : 1) * i * 0.105, z: 0 }
      const a = i === 1 ? pts[0] : pts[k - 1]
      lines +=
        '<line x1="' +
        a.x * 300 +
        '" y1="' +
        a.y * 180 +
        '" x2="' +
        x * 300 +
        '" y2="' +
        pts[k].y * 180 +
        '" stroke="#91e0c1" stroke-width="3"/><circle cx="' +
        x * 300 +
        '" cy="' +
        pts[k].y * 180 +
        '" r="4" fill="white"/>'
    }
  }
  out.innerHTML =
    hero('Rule output', classify.detectBasicGesture(pts).name) +
    '<svg viewBox="0 0 300 200">' +
    lines +
    '</svg><small>21 hand landmarks · synthetic pose</small>'
  points = pts
}

render()

function download(name, text) {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
