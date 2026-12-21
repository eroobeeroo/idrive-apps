'use strict';
/* The Cockpit+ host (src/cockpit_host.js) against the engine in package/cockpit, with the car's signals faked:
 * off by default, loaded only while wanted, its settings kept and checked, this app's fixed ones, the modes, and
 * the engine dormant while the car is parked. */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { CockpitHost, LEFT_OUT } = require('../src/cockpit_host.js');

const PKG = path.join(__dirname, '..', 'package');
const logs = [];
const log = { info: (m) => logs.push(`I ${m}`), warn: (m) => logs.push(`W ${m}`), error: (m) => logs.push(`E ${m}`), debug() {} };
const handlers = {};
const fakeSignals = {
    watch: (iface, inst, h) => { (handlers[iface] = handlers[iface] || []).push(h); return Promise.resolve({ shutdown() {} }); },
    proxy: () => Promise.reject(new Error('no proxies here')),
};
let loads = 0;
const load = (file) => {
    loads++;
    return /[\\/]kit[\\/]signals\.js$/.test(file) ? fakeSignals : require(file);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function condition(v) {
    (handlers['de.bmw.infrastructure.VehicleCondition'] || []).forEach((h) => h.VehicleCondition && h.VehicleCondition({ statusConditionVehicle: v }));
}

(async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'woc-cockpit-'));
    let host = new CockpitHost({ log, packageDir: PKG, dataDir, language: () => 'de', load });
    assert.strictEqual(host.mode(), 'standard');
    assert.strictEqual(host.get('enabled'), false);
    assert.strictEqual(host.running(), false, 'off by default: the engine is not loaded');
    assert.strictEqual(loads, 0);
    const offered = host.settings().map((d) => d.key);
    assert.ok(offered.length >= 50 && LEFT_OUT.every((k) => offered.indexOf(k) < 0), `offers Cockpit+'s settings but its HUD (${offered.length})`);
    console.log(`ok   off by default, the engine not loaded; ${offered.length} of Cockpit+'s settings offered, its HUD left out`);

    assert.strictEqual(host.set('widgetTrip', 'yes'), false, 'a bad value refused');
    assert.strictEqual(host.set('hudLine1', 'gear'), false, 'a HUD setting refused');
    assert.strictEqual(host.set('coldOilC', 75.5), true);
    assert.strictEqual(host.set('turnCardScale', 'large'), true);
    assert.strictEqual(host.running(), false, 'settings alone start nothing');
    console.log('ok   settings checked against Cockpit+\'s spec, kept, start nothing by themselves');

    host.setMode('full');
    assert.strictEqual(host.mode(), 'full');
    assert.strictEqual(host.get('mapHostMode'), 'fullview_dials');
    assert.strictEqual(host.wantsFullview(), true);
    assert.strictEqual(host.running(), true, 'a hosting mode runs the engine');
    const v = host._settings.values;
    assert.ok(v.enabled === true && v.displayTarget === 'cluster' && v.demo === 'off' && v.uiLanguage === 'en' &&
        v.widgetTrip === false && v.clusterSpeedOverlay === 'auto' && v.turnCardScale === 'large', 'fixed: cluster only, no demo; overlays off but the speed over the full-screen map');
    console.log('ok   full screen: the engine runs, on the cluster only, no demo data, every overlay off until they are turned on');

    host.setOff(true);
    assert.ok(!host.running() && host.wantsFullview() === false, 'Show on: Off: the engine stopped, no full-screen picture');
    host.setOff(false);
    assert.ok(host.running() && host.wantsFullview() === true, 'on again: back as set');
    console.log('ok   Show on: Off stops the overlays and the full-screen map; on again brings them back');

    host.set('enabled', true);
    assert.strictEqual(host._settings.values.widgetTrip, true, 'overlays on: Cockpit+\'s own defaults');
    host.setMode('centre');
    assert.strictEqual(host.get('mapHostMode'), 'center_panel');
    assert.strictEqual(host._settings.values.widgetTrip, false, 'the overlays go with the full-screen map only: none in centre mode');
    host.setMode('standard');
    assert.ok(!host.running() && host.wantsFullview() === false, 'the standard map: nothing runs, overlays on or not');
    host.setMode('full');
    assert.ok(host.running() && host._settings.values.widgetTrip === true, 'full screen again: the overlays back');
    console.log('ok   overlays only with the full-screen map; standard runs nothing');

    await sleep(300);
    condition('FAHREN');
    await sleep(600);
    condition('STANDFUNKTIONEN_KUNDE_NICHT_IM_FZG');
    await sleep(600);
    assert.ok(logs.some((l) => /SLEEP: car parked\/locked -> dormant.*\[PWF 3\]/.test(l)), 'dormant in standby:\n' + logs.join('\n'));
    console.log('ok   the engine goes dormant in standby (PWF 3, by name)');

    host.set('enabled', false);
    host.setMode('standard');
    assert.strictEqual(host.running(), false, 'standard and overlays off: stopped');
    const kept = JSON.parse(fs.readFileSync(path.join(dataDir, 'cockpit-settings.json'), 'utf8'));
    assert.ok(kept.turnCardScale === 'large' && kept.enabled === false && kept.mapHostMode === 'native');
    host = new CockpitHost({ log, packageDir: PKG, dataDir, language: () => 'zh-TW', load });
    assert.ok(host.get('turnCardScale') === 'large' && host.running() === false && host._settings.values.uiLanguage === 'zh-TW');
    console.log('ok   stopped when unwanted; settings kept across starts; Chinese for a Chinese car');

    /* the crash guard: a run that left the engine's marker counts as a crash; two within 15 min hold the engine off
     * until a setting changes */
    host.setMode('full');
    assert.strictEqual(host.running(), true);
    assert.ok(fs.existsSync(path.join(dataDir, 'cockpit-running.json')), 'the marker while the engine runs');
    const crashed1 = new CockpitHost({ log, packageDir: PKG, dataDir, language: () => 'en', load });   /* as if the app died */
    assert.ok(crashed1.running() && !crashed1.held, 'one crash: tries again');
    const crashed2 = new CockpitHost({ log, packageDir: PKG, dataDir, language: () => 'en', load });
    assert.ok(crashed2.held && !crashed2.running(), 'two crashes: held off');
    assert.ok(logs.some((l) => /engine held off after repeated crashes/.test(l)));
    crashed2.set('turnCardScale', 'compact');
    assert.ok(!crashed2.held && crashed2.running(), 'a changed setting: tries again');
    crashed2.stop();
    host.stop();
    crashed1.stop();
    assert.ok(!fs.existsSync(path.join(dataDir, 'cockpit-running.json')), 'no marker after a clean stop');
    console.log('ok   crash guard: two runs that died hold the engine off until a setting changes');
    host.stop();
    process.exit(0);
})().catch((e) => {
    console.error(e && e.stack || e);
    process.exit(1);
});
