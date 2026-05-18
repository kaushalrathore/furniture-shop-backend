import compression from 'compression';

export function apiCompression() {
  return compression({
    threshold: 1024,
    level: 6,
  });
}
