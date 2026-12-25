/* Which builder makes which floor. */
import { buildRoom } from './project.js';
import { buildFlightline } from './flightline.js';
import { buildPenthouse } from './penthouse.js';
import { buildGallery } from './gallery.js';
import { buildBodega } from './bodega.js';
import { SPACE } from '../plan.js';

/* each builder is made for its own floor, except project, which fits floors 3 to 6 */
const BUILDERS={bodega:buildBodega,gallery:buildGallery,penthouse:buildPenthouse,flightline:buildFlightline,project:buildRoom};
function getRoom(fl){ return BUILDERS[SPACE[fl].room](fl); }

export { getRoom };
