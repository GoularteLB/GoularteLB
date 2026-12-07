export const SANS = `'Segoe UI',-apple-system,BlinkMacSystemFont,'Noto Sans',Helvetica,Arial,sans-serif`;
export const MONO = `ui-monospace,'SFMono-Regular','Cascadia Code','JetBrains Mono',Menlo,Consolas,monospace`;

export const PALETTES = {
  dark: {
    card: '#161B22', border: '#30363D', inner: '#0D1117', title: '#F0F6FC', text: '#C9D1D9',
    muted: '#9198A1', track: '#30363D', accent: '#34D399', accentText: '#6EE7B7',
    accentBorder: '#1F6F54', accentBg: '#0B231C', idle: '#8B949E', badge: '#FACC15',
    badgeText: '#0D1117', primary: '#34D399', primaryText: '#04140E', camunda: '#FC5D0D',
    window: '#0D1117', windowBorder: '#E6EDF3', tip: '#F0F6FC', next: '#FACC15',
  },
  light: {
    card: '#FFFFFF', border: '#D1D9E0', inner: '#F6F8FA', title: '#1F2328', text: '#31363C',
    muted: '#59636E', track: '#D1D9E0', accent: '#1A7F5A', accentText: '#116149',
    accentBorder: '#8DDBB8', accentBg: '#E8F8F0', idle: '#6E7781', badge: '#FACC15',
    badgeText: '#1F2328', primary: '#1A7F5A', primaryText: '#FFFFFF', camunda: '#FC5D0D',
    window: '#FFFFFF', windowBorder: '#1F2328', tip: '#FFFFFF', next: '#9A6700',
  },
};

export const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const textWidth = (value, size, mono = false) => value.length * size * (mono ? 0.61 : 0.56);

export const svgDoc = ({ width, height, label, body, viewBox }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox ?? `0 0 ${width} ${height}`}" width="${width}" height="${height}" role="img" aria-label="${esc(label)}">` +
  `<title>${esc(label)}</title>${body}</svg>\n`;
