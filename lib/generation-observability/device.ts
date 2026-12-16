// Store coarse device families only: never the raw user agent or device model.
export function diagnosticBrowser(ua: string) {
  const browser = /Edg/i.test(ua) ? 'Edge' : /CriOS|Chrome/i.test(ua) ? 'Chrome' : /FxiOS|Firefox/i.test(ua) ? 'Firefox' : /Safari/i.test(ua) ? 'Safari' : 'Other';
  const os = /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Android/i.test(ua) ? 'Android' : /Windows/i.test(ua) ? 'Windows' : /Macintosh|Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Unknown';
  const device = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'tablet' : /Mobile|iPhone|iPod/i.test(ua) ? 'mobile' : /Windows|Macintosh|X11/i.test(ua) ? 'desktop' : 'unknown';
  return `${browser} / ${os} / ${device}`;
}
