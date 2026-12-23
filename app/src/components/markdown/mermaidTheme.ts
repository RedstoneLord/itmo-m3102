/** Токены сайта → цвета mermaid. Он понимает только hex, а у нас color-mix, поэтому цвет считает сам браузер — на точке холста */
export function mermaidTheme() {
  const root = getComputedStyle(document.documentElement);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const probe = document.body.appendChild(document.createElement('i'));
  const hex = (token: string) => {
    if (!pen) return '#888888';
    // Полупрозрачные цвета ложатся на лист схемы
    for (const name of ['--color-bg-elevated', token]) {
      probe.style.color = `var(${name})`;
      pen.fillStyle = getComputedStyle(probe).color;
      pen.fillRect(0, 0, 1, 1);
    }
    return `#${[...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
  };

  const sheet = hex('--color-bg-elevated');
  const text = hex('--color-text');
  const node = hex('--color-accent-soft');
  const edge = hex('--color-accent');
  const line = hex('--color-text-muted');
  const group = hex('--color-bg');
  const border = hex('--color-border-strong');
  probe.remove();

  return {
    darkMode: document.documentElement.dataset.theme === 'dark',
    fontFamily: root.getPropertyValue('--font-sans').trim() || 'sans-serif',
    fontSize: '15px',
    background: sheet,
    primaryColor: node,
    primaryTextColor: text,
    primaryBorderColor: edge,
    secondaryColor: group,
    secondaryTextColor: text,
    secondaryBorderColor: border,
    tertiaryColor: group,
    tertiaryTextColor: text,
    tertiaryBorderColor: border,
    textColor: text,
    lineColor: line,
    edgeLabelBackground: sheet,
    noteBkgColor: group,
    noteTextColor: text,
    noteBorderColor: border,
  };
}
