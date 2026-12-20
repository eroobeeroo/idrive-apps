'use strict';
/**
 * Writes the cluster overlay pages (src/cockpit_pages.js) into iDrive 7's RHMI
 * description: one state each (containers from 3), its
 * components (ids from 101, groups from 201) in uiDescription.json and application.xml,
 * each page's parent the page that opens it. Run again after changing
 * cockpit_pages.js; it replaces what it wrote before and touches nothing else.
 *
 *   node tools/gen_cockpit_pages.js [--check]   (--check: fail if the files differ)
 *
 * The pages' rows go on the main page (container 1), hidden; the app shows one page at a time (and
 * the focused row's description). Native components only, as the stock pages use them: a checkBox per on/off
 * setting, a valueList per choice, a stepped slider per number (its value
 * beside its label), headers between sections, buttons to open the next
 * page or move an overlay.
 */
const fs = require('fs');
const path = require('path');
const { PAGES, itemName } = require('../src/cockpit_pages.js');

const HERE = path.join(__dirname, '..');
const DIR = path.join(HERE, 'package', 'rhmiData', 'uiDescriptions');
const FIRST_CONTAINER = 3;
const FIRST_COMPONENT = 101;   /* below 256, as every working page here and the kit's: from 520 the head unit had no models for them (INVALID_MODELID, 0.11.1-0.11.4) */
const FIRST_GROUP = 201;
const MAIN_PREVIEW = 70;   /* the main page's preview, for the value lists' choices */

const prop = (value, type) => ({ value, type: type || 'UInt' });
const text = (value) => ({ value, type: 'Text' });

/* the pages' components in order: [id, name, type, widget, json, xmlProps] */
function layout(specDefs) {
    let id = FIRST_COMPONENT;
    return PAGES.map((page, pi) => {
        const comps = [];
        /* first row of each page: back to the page above it (the main page's own rows for the top one) */
        comps.push([id++, `${page.name}Back`, 'button', 'LT_Button_2Row_1TextDyn',
            { type: 'button', name: `${page.name}Back`, properties: { Visible: prop(0), Focusable: prop(3) }, rows: [{ Text: text('‹ Back') }] }, { 2: 0, 3: 3 }]);
        let heads = 0;
        page.items.forEach((it) => {
            const name = itemName(page, it);
            const kind = it[0];
            if (kind === 'head') {
                if (heads++ > 0 || comps.length > 1) {
                    comps.push([id++, `${name}Sep`, 'separator', null,
                        { type: 'separator', name: `${name}Sep`, properties: { Visible: prop(0) }, rows: [{}] }, { 2: 0 }]);
                }
                comps.push([id++, name, 'label', 'LT_Label_Header_1Row',
                    { type: 'label', name, properties: { Visible: prop(0), Focusable: prop(0) }, rows: [{ Text: text(it[1]) }] }, { 2: 0, 3: 0 }]);
            } else if (kind === 'check') {
                comps.push([id++, name, 'checkBox', 'LT_CheckBox_2Row_1TextDyn',
                    { type: 'checkBox', name, properties: { Visible: prop(0), Focusable: prop(3) },
                        rows: [{ Text: text(it[2]), eParam_RowSelected: { value: false, type: 'Bool' } }] }, { 2: 0, 3: 3 }]);
            } else if (kind === 'list') {
                comps.push([id++, name, 'valueList', 'LT_ValueList_Regular',
                    { type: 'valueList', name, properties: { Visible: prop(0), Focusable: prop(3), Preview: prop(MAIN_PREVIEW) },
                        cells: { HeaderText: text(it[2]), SelectedItem: prop(0) },
                        rows: it[3].map((c) => ({ ItemText: text(c[1]), ItemSelectionText: text(c[1]) })) }, { 2: 0, 3: 3, 4: MAIN_PREVIEW }]);
            } else if (kind === 'slider') {
                const d = specDefs[it[1]];
                const n = Math.max(1, ((d && d.steps) || [0, 1]).length - 1);
                comps.push([id++, name, 'slider', 'LT_Slider_LeftJustified_Fill_Steps',
                    { type: 'slider', name, properties: { Visible: prop(0), Focusable: prop(3) },
                        rows: [{ TextDescription: text(`${it[2]}: —`), TextDescriptionVisible: { value: true, type: 'Bool' },
                            MiddleIndicatorVisible: { value: false, type: 'Bool' }, MinValue: { value: 0, type: 'SInt' },
                            MaxValue: { value: n, type: 'SInt' }, NumberOfSteps: { value: n, type: 'SInt' } }] }, { 2: 0, 3: 3 }]);
            } else if (kind === 'open' || kind === 'action') {
                comps.push([id++, name, 'button', 'LT_Button_2Row_1TextDyn',
                    { type: 'button', name, properties: { Visible: prop(0), Focusable: prop(3) }, rows: [{ Text: text(it[2]) }] }, { 2: 0, 3: 3 }]);
            } else if (kind === 'status') {
                comps.push([id++, name, 'label', 'LT_Label_2Row_1TextDyn',
                    { type: 'label', name, properties: { Visible: prop(0), Focusable: prop(0) }, rows: [{ Text: text('—') }] }, { 2: 0, 3: 0 }]);
            } else {
                throw new Error(`${page.key}: unknown item ${kind}`);
            }
        });
        return { page, comps };
    });
}

/* The overlay pages' rows go on the app's main page (container 1), hidden; the app shows one page's rows at a time
 * in place of the main page's own. Pages of their own (containers 3-7, 0.11.0-0.11.8) never loaded on the car: the
 * head unit answered every update to them with INVALID_MODELID, while rows added to the app's first pages work. */
const NUM = (s) => s.replace(/"(\d+)":/g, '"#$1":');      /* number-named keys kept in their order through JSON */
const UNNUM = (s) => s.replace(/"#(\d+)":/g, '"$1":');

function uiDescription(file, pages) {
    const s = fs.readFileSync(file, 'utf8');
    const o = JSON.parse(NUM(s));
    Object.keys(o.containers).filter((k) => Number(k.slice(1)) >= FIRST_CONTAINER).forEach((k) => { delete o.containers[k]; });
    const main = o.containers['#1'].components;
    Object.keys(main).filter((k) => Number(k.slice(1)) >= FIRST_COMPONENT).forEach((k) => { delete main[k]; });
    pages.forEach((pg) => pg.comps.forEach(([id, , , , json]) => { main[`#${id}`] = json; }));
    return `${UNNUM(JSON.stringify(o, null, 2))}\n`;
}

function applicationXml(file, pages) {
    let s = fs.readFileSync(file, 'utf8');
    s = s.replace(/    <!-- cluster overlay pages: tools\/gen_cockpit_pages\.js -->\n[\s\S]*?    <!-- end of cluster overlay pages -->\n/, '');
    s = s.replace(/            <!-- cluster overlay rows: tools\/gen_cockpit_pages\.js -->\n[\s\S]*?            <!-- end of cluster overlay rows -->\n/, '');
    const xml = ['            <!-- cluster overlay rows: tools/gen_cockpit_pages.js -->'];
    pages.forEach((pg) => pg.comps.forEach(([id, , type, widget, , props]) => {
        xml.push(`            <component id="${id}" type="${type}"${widget ? ` widget="${widget}"` : ''}>`);
        Object.keys(props).forEach((k) => xml.push(`                <property id="${k}" value="${props[k]}"/>`));
        xml.push('            </component>');
    }));
    xml.push('            <!-- end of cluster overlay rows -->');
    const m = /(<container id="1" [\s\S]*?)(        <\/layoutGroup>\n    <\/container>)/.exec(s);
    if (!m) throw new Error(`${file}: container 1 not laid out as expected`);
    return s.slice(0, m.index) + m[1] + `${xml.join('\n')}\n` + m[2] + s.slice(m.index + m[0].length);
}

function main() {
    const check = process.argv.indexOf('--check') >= 0;
    const spec = JSON.parse(fs.readFileSync(path.join(HERE, 'package', 'cockpit', 'cockpit-spec.json'), 'utf8'));
    const defs = {};
    (Array.isArray(spec.settings) ? spec.settings : Object.keys(spec.settings).map((k) => Object.assign({ key: k }, spec.settings[k])))
        .forEach((x) => { defs[x.key] = x; });
    const pages = layout(defs);
    const stale = [];
    /* iDrive 7 only: Cockpit+ is written for its KOMBI, and iDrive 8's pages have widgets of their own */
    ['ID7'].forEach((g) => {
        [['uiDescription.json', uiDescription], ['application.xml', applicationXml]].forEach(([n, fn]) => {
            const file = path.join(DIR, g, n);
            const out = fn(file, pages);
            if (out !== fs.readFileSync(file, 'utf8')) {
                stale.push(path.relative(HERE, file));
                if (!check) fs.writeFileSync(file, out);
            }
        });
    });
    /* the main page's own rows (not its title or preview), for the app to hide while an overlay page shows */
    const ui = JSON.parse(NUM(fs.readFileSync(path.join(DIR, 'ID7', 'uiDescription.json'), 'utf8')));
    const own = Object.keys(ui.containers['#1'].components).filter((k) => Number(k.slice(1)) < FIRST_COMPONENT)
        .map((k) => ui.containers['#1'].components[k]).filter((c) => c.type !== 'title' && c.type !== 'preview').map((c) => c.name);
    const rowsFile = path.join(HERE, 'src', 'main_rows.js');
    const rows = `'use strict';\n/* The main page's own rows (iDrive 7), from its uiDescription: written by tools/gen_cockpit_pages.js. */\n` +
        `module.exports = ${JSON.stringify(own, null, 4).replace(/"/g, "'")};\n`;
    if (!fs.existsSync(rowsFile) || fs.readFileSync(rowsFile, 'utf8') !== rows) {
        stale.push(path.relative(HERE, rowsFile));
        if (!check) fs.writeFileSync(rowsFile, rows);
    }
    if (check && stale.length) {
        console.error(`gen_cockpit_pages: out of date: ${stale.join(', ')} (run node tools/gen_cockpit_pages.js)`);
        process.exitCode = 1;
        return;
    }
    console.log(`${check ? 'checked' : 'wrote'} ${pages.length} overlay pages on the main page, ${pages.reduce((n, p) => n + p.comps.length, 0)} components${stale.length && !check ? `: ${stale.join(', ')}` : ''}`);
}

if (require.main === module) main();

module.exports = { layout, FIRST_CONTAINER, FIRST_COMPONENT };
