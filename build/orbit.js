// The BookOrbit edition into dist/orbit/: node build/orbit.js or npm run build:orbit (see build/web.js, orbit/README.md).
process.env.COZY_BACKEND = 'bookorbit';
require('./web.js');
