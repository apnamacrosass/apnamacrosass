// Names for the kinds that are used in the data. A kind that is not in these lists is shown as it is written.

const PROJECT = { technology: 'Technology', machine: 'Machine', factory: 'Factory', lab: 'Laboratory', chip: 'Chip', robot: 'Robot', component: 'Component', software: 'Software', event: 'Event' };
const VIDEO = { maker: 'Official maker', university: 'University', research: 'Research institute', museum: 'Museum', agency: 'Space agency', press: 'Press', community: 'Community' };
const SOURCE = { official: 'Official', paper: 'Paper', museum: 'Museum', encyclopedia: 'Encyclopedia', code: 'Code', press: 'Press', agency: 'Public agency' };

const name = list => kind => (Object.hasOwn(list, kind) ? list[kind] : String(kind));

export const projectKind = name(PROJECT), videoKind = name(VIDEO), sourceKind = name(SOURCE);
