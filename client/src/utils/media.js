const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, '');

export const resolveMediaUrl = (pathOrUrl) => {
  if (!pathOrUrl) return '';
  if (
    pathOrUrl.startsWith('http://') ||
    pathOrUrl.startsWith('https://') ||
    pathOrUrl.startsWith('data:') ||
    pathOrUrl.startsWith('blob:') ||
    pathOrUrl.startsWith('/images/')
  ) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SERVER_ORIGIN}${normalized}`;
};

export default resolveMediaUrl;

