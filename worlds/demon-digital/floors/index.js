/* Which builder makes which floor. */
import { buildRoom } from './project.js';
import { buildFlightline } from './flightline.js';
import { buildPenthouse } from './penthouse.js';
import { buildGallery } from './gallery.js';
import { buildBodega } from './bodega.js';

function getRoom(fl){ return fl===1?buildBodega():fl===2?buildGallery():fl===8?buildPenthouse():fl===7?buildFlightline():buildRoom(fl); }

export { getRoom };
