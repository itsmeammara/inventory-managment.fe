const configuredApiUrl = process.env.REACT_APP_API_URL?.trim();
const currentHost = typeof window === 'undefined' ? 'localhost' : window.location.hostname;

export const API_URL = configuredApiUrl || `http://${currentHost}:5001`;
