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
 * Each page has the app's own pages' preview beside its list (picture and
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
const PARENT = { overlays: 1, nav: 'overlays', positions: 'overlays', units: 'overlays', alerts: 'overlays' };

const prop = (value, type) => ({ value, type: type || 'UInt' });
const text = (value) => ({ value, type: 'Text' });

/* the pages' components in order: [id, name, type, widget, json, xmlProps] */
function layout(specDefs) {
    let id = FIRST_COMPONENT;
    return PAGES.map((page, pi) => {
        const comps = [];
        comps.push([id++, `${page.name}Title`, 'title', null,
            { type: 'title', name: `${page.name}Title`, properties: { Visible: prop(1) }, rows: [{ Text: { value: page.title, type: 'Text' } }] }, { 2: 1 }]);   /* plain text: the head unit refused the title with SID_WOC_* (INVALID_MODELID, 0.11.6) */
        /* the preview beside the list, as on the app's own pages: a state of
         * this widget with no preview opened blank on the car (0.11.0-0.11.2) */
        const preview = id++;
        comps.push([preview, `${page.name}Preview`, 'preview', 'LT_PreviewTable_1Graphic_1TextBottom',
            { type: 'preview', name: `${page.name}Preview` }, {}]);
        let heads = 0;
        page.items.forEach((it) => {
            const name = itemName(page, it);
            const kind = it[0];
            if (kind === 'head') {
                if (heads++ > 0 || comps.length > 1) {
                    comps.push([id++, `${name}Sep`, 'separator', null,
                        { type: 'separator', name: `${name}Sep`, properties: { Visible: prop(1) }, rows: [{}] }, { 2: 1 }]);
                }
                comps.push([id++, name, 'label', 'LT_Label_Header_1Row',
                    { type: 'label', name, properties: { Visible: prop(1), Focusable: prop(0) }, rows: [{ Text: text(it[1]) }] }, { 2: 1, 3: 0 }]);
            } else if (kind === 'check') {
                comps.push([id++, name, 'checkBox', 'LT_CheckBox_2Row_1TextDyn',
                    { type: 'checkBox', name, properties: { Visible: prop(1), Focusable: prop(3) },
                        rows: [{ Text: text(it[2]), eParam_RowSelected: { value: false, type: 'Bool' } }] }, { 2: 1, 3: 3 }]);
            } else if (kind === 'list') {
                comps.push([id++, name, 'valueList', 'LT_ValueList_Regular',
                    { type: 'valueList', name, properties: { Visible: prop(1), Focusable: prop(3), Preview: prop(preview) },
                        cells: { HeaderText: text(it[2]), SelectedItem: prop(0) },
                        rows: it[3].map((c) => ({ ItemText: text(c[1]), ItemSelectionText: text(c[1]) })) }, { 2: 1, 3: 3, 4: preview }]);
            } else if (kind === 'slider') {
                const d = specDefs[it[1]];
                const n = Math.max(1, ((d && d.steps) || [0, 1]).length - 1);
                comps.push([id++, name, 'slider', 'LT_Slider_LeftJustified_Fill_Steps',
                    { type: 'slider', name, properties: { Visible: prop(1), Focusable: prop(3) },
                        rows: [{ TextDescription: text(`${it[2]}: —`), TextDescriptionVisible: { value: true, type: 'Bool' },
                            MiddleIndicatorVisible: { value: false, type: 'Bool' }, MinValue: { value: 0, type: 'SInt' },
                            MaxValue: { value: n, type: 'SInt' }, NumberOfSteps: { value: n, type: 'SInt' } }] }, { 2: 1, 3: 3 }]);
            } else if (kind === 'open' || kind === 'action') {
                comps.push([id++, name, 'button', 'LT_Button_2Row_1TextDyn',
                    { type: 'button', name, properties: { Visible: prop(1), Focusable: prop(3) }, rows: [{ Text: text(it[2]) }] }, { 2: 1, 3: 3 }]);
            } else if (kind === 'status') {
                comps.push([id++, name, 'label', 'LT_Label_2Row_1TextDyn',
                    { type: 'label', name, properties: { Visible: prop(1), Focusable: prop(0) }, rows: [{ Text: text('—') }] }, { 2: 1, 3: 0 }]);
            } else {
                throw new Error(`${page.key}: unknown item ${kind}`);
            }
        });
        return { page, container: FIRST_CONTAINER + pi, comps, preview };
    });
}

function parentOf(pages, key) {
    const p = PARENT[key];
    return typeof p === 'number' ? p : pages.find((x) => x.page.key === p).container;
}

/* Text splicing, not JSON.parse/stringify: that would reorder the number-named components of the app's own pages.
 * Everything up to the last container before FIRST_CONTAINER stays as it is; the pages follow it. */
function uiDescription(file, pages) {
    const s = fs.readFileSync(file, 'utf8');
    JSON.parse(s);
    const cut = s.search(new RegExp(`,\\n    "${FIRST_CONTAINER}": \\{`));
    const end = s.lastIndexOf('\n  }\n}');
    if (end < 0) throw new Error(`${file}: not laid out as expected (containers at 2 spaces)`);
    const head = s.slice(0, cut >= 0 ? cut : end);
    const parts = pages.map((pg) => {
        const comps = {};
        pg.comps.forEach(([id, , , , json]) => { comps[String(id)] = json; });
        const c = { type: 'state', name: pg.page.state, properties: { ParentState: prop(parentOf(pages, pg.page.key)), Preview: prop(pg.preview) },
            components: comps };
        return `    "${pg.container}": ${JSON.stringify(c, null, 2).replace(/\n/g, '\n    ')}`;
    });
    const out = `${head},\n${parts.join(',\n')}\n  }\n}\n`;
    JSON.parse(out);
    return out;
}

function applicationXml(file, pages) {
    let s = fs.readFileSync(file, 'utf8');
    s = s.replace(/    <!-- cluster overlay pages: tools\/gen_cockpit_pages\.js -->\n[\s\S]*?    <!-- end of cluster overlay pages -->\n/, '');
    let group = FIRST_GROUP;
    const xml = ['    <!-- cluster overlay pages: tools/gen_cockpit_pages.js -->'];
    pages.forEach((pg) => {
        xml.push(`    <container id="${pg.container}" type="state" widget="LT_State_Regular_ContentHidden">`);
        xml.push(`        <property id="9" value="${parentOf(pages, pg.page.key)}"/>`);
        xml.push(`        <property id="4" value="${pg.preview}"/>`);
        const [title, preview, ...rest] = pg.comps;
        xml.push(`        <layoutGroup id="${group++}" name="Titlebar">`);
        xml.push(`            <component id="${title[0]}" type="title">`, '                <property id="2" value="1"/>', '            </component>');
        xml.push('        </layoutGroup>');
        xml.push(`        <layoutGroup id="${group++}" name="ContentPreview">`);
        xml.push(`            <component id="${preview[0]}" type="preview" widget="${preview[3]}"/>`);
        xml.push('        </layoutGroup>');
        xml.push(`        <layoutGroup id="${group++}" name="List">`, '            <property id="3" value="1"/>');
        rest.forEach(([id, , type, widget, , props]) => {
            xml.push(`            <component id="${id}" type="${type}"${widget ? ` widget="${widget}"` : ''}>`);
            Object.keys(props).forEach((k) => xml.push(`                <property id="${k}" value="${props[k]}"/>`));
            xml.push('            </component>');
        });
        xml.push('        </layoutGroup>', '    </container>');
    });
    xml.push('    <!-- end of cluster overlay pages -->');
    return s.replace('</application>', `${xml.join('\n')}\n</application>`);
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
    if (check && stale.length) {
        console.error(`gen_cockpit_pages: out of date: ${stale.join(', ')} (run node tools/gen_cockpit_pages.js)`);
        process.exitCode = 1;
        return;
    }
    console.log(`${check ? 'checked' : 'wrote'} ${pages.length} pages, ${pages.reduce((n, p) => n + p.comps.length, 0)} components${stale.length && !check ? `: ${stale.join(', ')}` : ''}`);
}

if (require.main === module) main();

module.exports = { layout, FIRST_CONTAINER, FIRST_COMPONENT };
