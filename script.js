const colorInput = document.getElementById('color');
const hexInput = document.getElementById('hex');
const paletteEl = document.getElementById('palette');
const cssOut = document.getElementById('cssOut');
const preview = document.getElementById('preview');
const toast = document.getElementById('toast');

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.min(100, Math.max(0, s)) / 100;
  l = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return (
    '#' +
    rgb
      .map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

function buildPalette(hex) {
  const { h, s } = hexToHsl(hex);
  const sat = Math.min(Math.max(s, 18), 72);
  const soft = Math.min(sat, 34);
  return [
    ['background', '背景', hslToHex(h, soft * 0.55, 93)],
    ['surface', '卡片面', hslToHex(h, soft * 0.4, 97.5)],
    ['primary', '主色', hex.toLowerCase()],
    ['primary-hover', '主色悬停', hslToHex(h, sat, Math.max(hexToHsl(hex).l - 9, 18))],
    ['primary-soft', '主色浅底', hslToHex(h, soft, 88)],
    ['accent', '强调色', hslToHex(h + 150, Math.min(sat + 6, 68), 46)],
    ['text', '正文', hslToHex(h, Math.min(soft, 26), 21)],
    ['text-muted', '次要文字', hslToHex(h, Math.min(soft, 20), 52)],
    ['border', '边框', hslToHex(h, soft * 0.7, 84)],
    ['success', '成功', hslToHex(140, 38, 42)],
    ['warning', '警告', hslToHex(38, 78, 46)],
    ['danger', '危险', hslToHex(4, 62, 52)],
  ];
}

let current = [];

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 1600);
}

function cssText() {
  const lines = current.map(([name, , value]) => `  --${name}: ${value};`);
  return `:root {\n${lines.join('\n')}\n}`;
}

function render(hex) {
  current = buildPalette(hex);
  const byName = Object.fromEntries(current.map(([n, , v]) => [n, v]));

  paletteEl.innerHTML = '';
  for (const [name, label, value] of current) {
    const btn = document.createElement('button');
    btn.className = 'swatch';
    btn.innerHTML = `<div class="chip" style="background:${value}"></div>
      <div class="info"><div class="name">${label}</div>
      <div class="value">--${name}: ${value}</div></div>`;
    btn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(value);
      showToast(`已复制 ${value}`);
    });
    paletteEl.appendChild(btn);
  }

  preview.style.background = byName.background;
  const card = preview.querySelector('.preview-card');
  card.style.background = byName.surface;
  card.style.borderColor = byName.border;
  card.style.color = byName.text;
  card.querySelector('.muted').style.color = byName['text-muted'];
  card.querySelector('.btn-primary').style.background = byName.primary;
  card.querySelector('.btn-accent').style.background = byName.accent;

  cssOut.textContent = cssText();
}

colorInput.addEventListener('input', () => {
  hexInput.value = colorInput.value;
  render(colorInput.value);
});
hexInput.addEventListener('change', () => {
  let v = hexInput.value.trim();
  if (!v.startsWith('#')) v = '#' + v;
  if (/^#[0-9a-fA-F]{6}$/.test(v)) {
    colorInput.value = v;
    hexInput.value = v.toLowerCase();
    render(v);
  } else {
    hexInput.value = colorInput.value;
    showToast('请输入 6 位十六进制色值，如 #9a6b3f');
  }
});
document.getElementById('random').addEventListener('click', () => {
  const hex = hslToHex(Math.random() * 360, 38 + Math.random() * 30, 38 + Math.random() * 18);
  colorInput.value = hex;
  hexInput.value = hex;
  render(hex);
});
document.getElementById('copyCss').addEventListener('click', async () => {
  await navigator.clipboard.writeText(cssText());
  showToast('CSS 变量已复制');
});
document.getElementById('downloadCss').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([cssText() + '\n'], { type: 'text/css' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'theme.css';
  a.click();
  URL.revokeObjectURL(url);
});

render(colorInput.value);
