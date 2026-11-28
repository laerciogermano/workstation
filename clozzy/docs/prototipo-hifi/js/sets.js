/* dois conjuntos de telas sobre a mesma base: celular (screens-d) e navegador (web/js/screens) */
'use strict';

const copyScreens = () => Object.fromEntries(Object.entries(SCREENS).map(([k, v]) => [k, { ...v }]));
const resetScreens = (set) => { Object.keys(SCREENS).forEach((k) => delete SCREENS[k]); Object.assign(SCREENS, set); };
