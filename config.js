// Defaults to same-origin API via the CRA development proxy.
// An alternative origin must be deliberately configured by the developer.
export const API_BASE_URL = (process.env.REACT_APP_API_BASE_URL || '').replace(/\/$/, '');
