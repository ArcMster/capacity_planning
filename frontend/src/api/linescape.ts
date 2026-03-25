import client from './client';

function get(path: string, params: Record<string, any> = {}) {
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== '') clean[k] = v;
  }
  return client.get(path, { params: clean }).then(r => r.data);
}

export const linescapeApi = {
  carriers:  (p?: object) => get('/linescape/carriers/', p),
  contacts:  (p?: object) => get('/linescape/contacts/', p),
  locations: (p?: object) => get('/linescape/locations/', p),
  portcalls: (p?: object) => get('/linescape/portcalls/', p),
  portpairs: (p?: object) => get('/linescape/portpairs/', p),
  ports:     (p?: object) => get('/linescape/ports/', p),
  routes:    (p?: object) => get('/linescape/routes/', p),
  sailings:  (p?: object) => get('/linescape/sailings/', p),
  tracking:  (p?: object) => get('/linescape/tracking/', p),
  usage:     ()           => get('/linescape/usage/'),
  vessels:   (p?: object) => get('/linescape/vessels/', p),
  voyages:   (p?: object) => get('/linescape/voyages/', p),
};
