'use strict';
/**
 * The cluster's modes and Cockpit+'s overlays on this app's pages: what each
 * page shows, read both by tools/gen_cockpit_pages.js (which writes them
 * into uiDescription.json and application.xml) and by the app (which binds
 * them to src/cockpit_host.js).
 *
 * The settings and their values are Hyperionism's Cockpit+'s
 * (github.com/Hyperionism/idrive7-cockpit-plus, GPL-3.0); the pages follow
 * its own (General, Units, Alerts, Cluster, Nav & speed, Positions), less
 * its HUD (this app's Waze turns draw there). Labels are this app's, in
 * English; tools/gen_locales.js translates them like the app's others.
 *
 * Items:
 *   ['head', label]                          a section header (a separator before it, but first)
 *   ['check', key, label]                    a Cockpit+ on/off setting: checkBox
 *   ['list', key, header, [[value, label]]]  a Cockpit+ choice: valueList
 *   ['slider', key, label]                   a Cockpit+ number (its steps): slider, the value beside its label
 *   ['open', page, label]                    a button opening another of these pages
 *   ['action', name, label]                  a button doing name (positions, alert previews)
 *   ['status', name]                         a label the app writes (name)
 */

/* the main page's mode list: this app's modes (cockpit_host.js MODES) */
const MODE_CHOICES = [
    ['standard', 'Standard map'],
    ['full', 'Full screen between dials'],
    ['centre', 'Centre map between dials'],
];

const PLATES = [['none', 'No background'], ['glass_light', 'Light glass'], ['glass_frost', 'Frosted glass'],
    ['glass', 'Dark glass'], ['outline_only', 'Outline only']];
const SCALES = [['compact', 'Compact'], ['standard', 'Standard'], ['large', 'Large'], ['xlarge', 'Extra large']];

const PAGES = [
    {
        key: 'overlays', state: 'ST_OnlineApps_WazeClusterOverlays', name: 'wocCk', sid: 'SID_WOC_OVERLAYS', title: 'Cluster overlays',
        items: [
            ['check', 'enabled', 'Show overlays'],
            ['status', 'state'],
            ['open', 'nav', 'Turn card, arrival time and speed'],
            ['open', 'positions', 'Move overlays'],
            ['head', 'Right panel'],
            ['check', 'widgetMedia', 'Media'],
            ['check', 'mediaBackdrop', 'Album art backdrop'],
            ['check', 'mediaShowAlbum', 'Album name'],
            ['check', 'widgetTrip', 'Efficiency and trip'],
            ['check', 'widgetTpms', 'Vehicle health and tyres'],
            ['head', 'Readouts'],
            ['list', 'gearDisplay', 'Gear', [['below_speed', 'Below the speed'], ['next_to_d', 'Next to D'], ['off', 'Off']]],
            ['list', 'belowSpeedLine1', 'Below the speed, top', [['efficiency', 'Efficiency or charging power'], ['off', 'Off']]],
            ['list', 'belowSpeedLine2', 'Below the speed, bottom', [['power', 'Power, revs and boost'], ['off', 'Off']]],
            ['list', 'belowSpeedPlate', 'Below the speed, background', PLATES],
            ['list', 'brakeIndicator', 'Friction brake', [['bar_num', 'Segments and g'], ['bar_only', 'Segments'], ['off', 'Off']]],
            ['check', 'cabinTempDisplay', 'Cabin temperature'],
            ['list', 'cornerLeftDisplay', 'Bottom left', [['oil_cool', 'Oil and coolant'], ['oil_gbx', 'Oil and gearbox oil'], ['off', 'Off']]],
            ['list', 'cornerRightDisplay', 'Bottom right', [['auto', 'Automatic'], ['soc12', '12 V battery %'], ['batt', 'High-voltage battery temperature'],
                ['gbx', 'Gearbox oil temperature'], ['v12', '12 V battery voltage'], ['iat', 'Intake air temperature'],
                ['soc', 'High-voltage battery %'], ['off', 'Off']]],
            ['check', 'hvSocGauge', 'High-voltage battery % on the gauge'],
            ['check', 'iceChargeBar', 'Engine charging the battery'],
            ['head', 'Car'],
            ['list', 'vehicle', 'Drive', [['auto', 'Automatic'], ['bev', 'Electric'], ['phev', 'Plug-in hybrid'], ['ice', 'Petrol or diesel']]],
            ['check', 'smartAlerts', 'Alerts (tyres, 12 V, gearbox)'],
            ['open', 'alerts', 'Try the alerts'],
            ['open', 'units', 'Units and warning temperatures'],
        ],
    },
    {
        key: 'nav', state: 'ST_OnlineApps_WazeClusterCkNav', name: 'wocCkNav', sid: 'SID_WOC_CK_NAV', title: 'Turn card, arrival time and speed',
        items: [
            ['head', 'Map'],
            ['list', 'nativeMapZoom', 'Zoom in the map slot', [['100', '1.0×, all of it'], ['110', '1.1×'], ['120', '1.2×'], ['130', '1.3×'],
                ['140', '1.4×'], ['150', '1.5×, closest']]],
            ['list', 'mapBezelFeather', 'Edge fade', [['standard', 'Standard'], ['tight', 'Narrow, more map'], ['wide', 'Wide'], ['custom', 'Custom']]],
            ['slider', 'mapBezelFeatherCustomPx', 'Custom edge fade'],
            ['head', 'Turn card'],
            ['check', 'clusterTurnCard', 'Turn card'],
            ['list', 'turnCardTriggerM', 'Shown from', [['200', '200 m before the turn'], ['350', '350 m before the turn'], ['500', '500 m before the turn'],
                ['800', '800 m before the turn'], ['always', 'Whole route']]],
            ['list', 'turnCardAlign', 'Text', [['auto_fit', 'Fitted and centred'], ['center', 'Centred'], ['left', 'Left']]],
            ['list', 'turnCardScale', 'Size', SCALES],
            ['slider', 'turnCardTextOffsetX', 'Text position'],
            ['list', 'turnCardPlate', 'Background', PLATES],
            ['head', 'Arrival time'],
            ['check', 'clusterEtaPill', 'Arrival time'],
            ['list', 'etaPillScale', 'Size', SCALES],
            ['list', 'etaPillPlate', 'Background', PLATES],
            ['head', 'Speed'],
            ['list', 'clusterSpeedOverlay', 'Digital speed', [['auto', 'With the full-screen map'], ['on', 'Always'], ['off', 'Off']]],
            ['list', 'speedDisplayOffset', 'Speed shown', [['0', 'True speed'], ['oem', 'As BMW shows it'], ['1', '+1'], ['2', '+2'], ['3', '+3'],
                ['4', '+4'], ['5', '+5'], ['6', '+6'], ['-1', '−1'], ['-2', '−2']]],
            ['list', 'speedFontStyle', 'Font', [['sport', 'Sport'], ['oem', 'BMW']]],
            ['list', 'speedScale', 'Size', SCALES],
            ['list', 'speedPlate', 'Background', PLATES],
        ],
    },
    {
        key: 'positions', state: 'ST_OnlineApps_WazeClusterCkPos', name: 'wocCkPos', sid: 'SID_WOC_CK_POS', title: 'Move overlays',
        items: [
            ['list', 'posTarget', 'Overlay', [['turn_card', 'Turn card'], ['turn_card_text', 'Turn card text'], ['eta_pill', 'Arrival time'],
                ['speed_overlay', 'Digital speed'], ['gear_d', 'Gear'], ['cluster_all', 'Readouts around the dials']]],
            ['list', 'posStep', 'Step', [['2', 'Fine'], ['10', 'Standard'], ['30', 'Fast']]],
            ['status', 'position'],
            ['action', 'left', 'Left'],
            ['action', 'right', 'Right'],
            ['action', 'up', 'Up'],
            ['action', 'down', 'Down'],
            ['action', 'resetOne', 'Back to where it was'],
            ['action', 'resetAll', 'All back to where they were'],
        ],
    },
    {
        key: 'units', state: 'ST_OnlineApps_WazeClusterCkUnits', name: 'wocCkUnits', sid: 'SID_WOC_CK_UNITS', title: 'Units and warning temperatures',
        items: [
            ['list', 'unitSystem', 'Units', [['auto', 'As the car'], ['us', 'US'], ['metric', 'Metric'], ['uk', 'UK']]],
            ['list', 'tempUnit', 'Temperature', [['auto', 'Automatic'], ['F', '°F'], ['C', '°C']]],
            ['list', 'fuelEffUnit', 'Fuel consumption', [['auto', 'Automatic'], ['mpg_us', 'mpg (US)'], ['mpg_uk', 'mpg (UK)'], ['l_100km', 'l/100 km'], ['km_l', 'km/l']]],
            ['list', 'evEffUnit', 'Electric consumption', [['auto', 'Automatic'], ['mi_kwh', 'mi/kWh'], ['kwh_100km', 'kWh/100 km'], ['wh_mi', 'Wh/mi']]],
            ['list', 'pressUnit', 'Pressure', [['auto', 'Automatic'], ['psi', 'psi'], ['bar', 'bar']]],
            ['head', 'Warning temperatures'],
            ['slider', 'coldOilC', 'Oil warm from'],
            ['slider', 'oilWarnC', 'Oil too hot from'],
            ['slider', 'coolantWarnC', 'Coolant too hot from'],
            ['slider', 'gearboxWarnC', 'Gearbox oil too hot from'],
        ],
    },
    {
        key: 'alerts', state: 'ST_OnlineApps_WazeClusterCkAlerts', name: 'wocCkAlerts', sid: 'SID_WOC_CK_ALERTS', title: 'Try the alerts',
        items: [
            ['status', 'alert'],
            ['action', 'tpms_low', 'Tyre pressure low'],
            ['action', 'tpms_crit', 'Tyre flat'],
            ['action', 'tpms_hot', 'Tyre hot'],
            ['action', 'gbx_warn', 'Gearbox hot'],
            ['action', 'gbx_crit', 'Gearbox too hot'],
            ['action', 'soc12', '12 V battery low'],
            ['action', 'v12', '12 V voltage too low'],
            ['action', 'clear', 'Stop the alert'],
        ],
    },
];

/* Cockpit+'s position targets (its main.js "Widget Position Studio", less the HUD's): the settings each moves and
 * how far */
const POSITIONS = {
    turn_card: { x: 'turnCardNudgeX', y: 'turnCardNudgeY', minX: -520, maxX: 520, minY: -18, maxY: 500 },
    turn_card_text: { x: 'turnCardTextOffsetX', y: 'turnCardNudgeY', minX: -80, maxX: 80, minY: -18, maxY: 500 },
    eta_pill: { x: 'etaPillNudgeX', y: 'etaPillNudgeY', minX: -520, maxX: 520, minY: -560, maxY: 60 },
    speed_overlay: { x: 'speedOverlayNudgeX', y: 'speedOverlayNudgeY', minX: -300, maxX: 960, minY: -300, maxY: 220 },
    gear_d: { x: 'gearNudgeX', y: 'gearNudgeY', minX: -300, maxX: 960, minY: -360, maxY: 220 },
    cluster_all: { x: 'clusterNudgeX', y: 'clusterNudgeY', minX: -12, maxX: 12, minY: -12, maxY: 12 },
};

/* The component name of an item: the page's name, then the setting's or action's */
function itemName(page, item) {
    const kind = item[0];
    if (kind === 'head') return `${page.name}Head${page.items.filter((x) => x[0] === 'head').indexOf(item)}`;
    const id = item[1];
    return `${page.name}${kind === 'open' ? 'Open' : kind === 'action' ? 'Do' : kind === 'status' ? 'Status' : ''}${id[0].toUpperCase()}${id.slice(1)}`;
}

function page(key) {
    return PAGES.find((p) => p.key === key) || null;
}

/* labels that read the same in every language (units, numbers, names): shown as they are, not translated */
const LITERAL = ['1.1×', '1.2×', '1.3×', '1.4×', '+1', '+2', '+3', '+4', '+5', '+6', '−1', '−2', 'BMW', 'US', 'UK', '°F', '°C',
    'mpg (US)', 'mpg (UK)', 'l/100 km', 'km/l', 'mi/kWh', 'kWh/100 km', 'Wh/mi', 'psi', 'bar'];

/* every English text these pages show and translate (for gen_locales and the translation test) */
function words() {
    const out = [];
    const add = (w) => { if (out.indexOf(w) < 0 && LITERAL.indexOf(w) < 0) out.push(w); };
    MODE_CHOICES.forEach((c) => add(c[1]));
    PAGES.forEach((p) => {
        add(p.title);
        p.items.forEach((it) => {
            if (it[0] === 'head') add(it[1]);
            else if (it[0] !== 'status') add(it[2]);
            if (it[0] === 'list') it[3].forEach((c) => add(c[1]));
        });
    });
    return out;
}

module.exports = { MODE_CHOICES, PAGES, POSITIONS, LITERAL, itemName, page, words };
