'use strict';
/**
 * The cluster's modes and overlays from Hyperionism's Cockpit+
 * (github.com/Hyperionism/idrive7-cockpit-plus, GPL-3.0), in this app.
 *
 * Its engine (signal hub, trackers, overlay renderer; package/cockpit/, see
 * tools/sync_cockpit.js) is loaded with Node's require, outside the app's
 * bundle, only while it is wanted: a mode other than the standard map, or
 * the overlays on. Its settings are kept here (data/cockpit-settings.json)
 * and handed to it as Cockpit+'s own settings object, with a few fixed by
 * this app: the cluster only (the HUD is this app's Waze turns), no demo
 * data, its language from the app's.
 *
 * The engine goes dormant by itself while the car is parked or in standby
 * (no render link, no watchers, no UDS reads; Cluster+'s sleep fixes).
 *
 *   const host = new CockpitHost({ log, packageDir, dataDir, language: () => 'en' });
 *   host.mode() / host.setMode('standard' | 'full' | 'centre')
 *   host.get(key) / host.set(key, value)   Cockpit+'s settings (SETTINGS lists what this app offers)
 *   host.running()                          whether the engine is loaded and running
 *   host.on('change', fn)                   any of the above changed
 *   host.stop()
 *
 * Node 8; no dependencies.
 */
const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');

/* this app's modes: Cockpit+'s mapHostMode */
const MODES = ['standard', 'full', 'centre'];
const HOST_MODES = { standard: 'native', full: 'fullview_dials', centre: 'center_panel' };
const CRASHES = 2;
const CRASH_WINDOW_MS = 15 * 60000;

/* Cockpit+'s settings this app leaves out: its HUD (this app's Waze turns draw there), where it draws, its
 * language (the app's) and demo data (never on the car's cluster). Fixed to FIXED. */
const LEFT_OUT = ['displayTarget', 'uiLanguage', 'demo', 'hudNavMode', 'hudHeadway', 'hudLine1', 'hudLine2', 'hudLine3',
    'hudNudgeX', 'hudNudgeY'];
const FIXED = { displayTarget: 'cluster', demo: 'off', hudNavMode: 'yield_route', hudHeadway: 'off',
    hudLine1: 'off', hudLine2: 'off', hudLine3: 'off', hudNudgeX: 0, hudNudgeY: 0 };
/* this app's defaults where they differ from Cockpit+'s: off until chosen, the standard map */
const DEFAULTS = { enabled: false, mapHostMode: 'native' };
/* With the overlays off, a mode that hosts the map still runs the engine, with every overlay off but the digital
 * speed, shown only over the full-screen map ('auto'): that map covers the cluster's own. */
const OVERLAYS_OFF = { widgetMedia: false, widgetTrip: false, widgetTpms: false, clusterTurnCard: false, clusterEtaPill: false,
    clusterSpeedOverlay: 'auto', belowSpeedLine1: 'off', belowSpeedLine2: 'off', gearDisplay: 'off', cabinTempDisplay: false,
    brakeIndicator: 'off', cornerLeftDisplay: 'off', cornerRightDisplay: 'off', hvSocGauge: false, iceChargeBar: false,
    smartAlerts: false };

/* Cockpit+'s settings, from its spec: [{ key, type, default, options, min, max, step, label }] */
function specSettings(spec) {
    const s = (spec && spec.settings) || [];
    return (Array.isArray(s) ? s : Object.keys(s).map((k) => Object.assign({ key: k }, s[k])))
        .map((x) => Object.assign({}, x, { options: (x.options || []).map((o) => (Array.isArray(o) ? { value: o[0], label: o[1] } :
            (o && typeof o === 'object' ? o : { value: o, label: String(o) }))) }));
}

class CockpitHost extends EventEmitter {
    /* opts: log, packageDir (the installed package: javascript/'s parent), dataDir, language () -> code,
     * load (tests: (file) -> module, in place of Node's require) */
    constructor(opts) {
        super();
        this._log = opts.log;
        this._dir = path.join(opts.packageDir, 'cockpit');
        this._file = path.join(opts.dataDir, 'cockpit-settings.json');
        this._dataDir = opts.dataDir;
        this._language = opts.language || (() => 'en');
        /* Node's require, not the bundle's: the engine is not in the bundle */
        const nodeRequire = require;
        this._load = opts.load || ((file) => nodeRequire(file));
        this._spec = null;
        this._defs = [];
        try {
            this._spec = JSON.parse(fs.readFileSync(path.join(this._dir, 'cockpit-spec.json'), 'utf8'));
            this._defs = specSettings(this._spec);
        } catch (e) {
            this._log.warn(`cockpit: no engine in the package (${e.message})`);
        }
        this._stored = {};
        try {
            const j = JSON.parse(fs.readFileSync(this._file, 'utf8'));
            if (j && typeof j === 'object' && !Array.isArray(j)) this._stored = j;
        } catch (e) { /* none yet */ }
        this._listeners = [];
        this._state = null;
        /* Crash guard: a marker while the engine runs, taken away when it stops; one left by a run that did not stop
         * counts as a crash. CRASHES of them within CRASH_WINDOW_MS keep the engine off until a setting changes. */
        this._marker = path.join(opts.dataDir, 'cockpit-running.json');
        this._crashes = [];
        this.held = false;
        try {
            const m = JSON.parse(fs.readFileSync(this._marker, 'utf8'));
            const now = Date.now();
            this._crashes = (Array.isArray(m.crashes) ? m.crashes : []).concat([now]).filter((t) => now - t < CRASH_WINDOW_MS);
            this._log.warn(`cockpit: the engine did not stop last time (started ${new Date(m.startedAt).toISOString()}); ` +
                `${this._crashes.length} such in ${CRASH_WINDOW_MS / 60000} min`);
            if (this._crashes.length >= CRASHES) {
                this.held = true;
                this._log.warn('cockpit: engine held off after repeated crashes; change a cluster setting to try again');
            }
        } catch (e) { /* no marker: the last run stopped */ }
        const self = this;
        /* Cockpit+'s settings object: the values it sees (stored over defaults, fixed, overlays off), set() keeps them */
        this._settings = {
            get values() { return self._values(); },
            get: (k) => self._values()[k],
            set: (k, v) => self.set(k, v),
            onChange: (fn) => { self._listeners.push(fn); },
        };
        this._sync();
    }

    /* Cockpit+'s settings this app offers: SETTINGS without LEFT_OUT */
    settings() {
        return this._defs.filter((d) => LEFT_OUT.indexOf(d.key) < 0);
    }

    def(key) {
        return this._defs.find((d) => d.key === key) || null;
    }

    get(key) {
        if (this._stored[key] !== undefined) return this._stored[key];
        if (DEFAULTS[key] !== undefined) return DEFAULTS[key];
        const d = this.def(key);
        return d ? d.default : undefined;
    }

    set(key, value) {
        const d = this.def(key);
        if (!d || LEFT_OUT.indexOf(key) >= 0 || !this._valid(d, value) || this.get(key) === value) return false;
        this._stored[key] = value;
        this._save();
        if (this.held) {   /* the driver changed something: the engine may try again */
            this.held = false;
            this._crashes = [];
        }
        this._log.info(`cockpit: ${key} = ${JSON.stringify(value)}`);
        this._listeners.forEach((fn) => { try { fn(key); } catch (e) { this._log.warn(`cockpit settings listener: ${e.message}`); } });
        this._sync();
        this.emit('change');
        return true;
    }

    mode() {
        const hm = this.get('mapHostMode');
        return MODES.find((m) => HOST_MODES[m] === hm) || 'standard';
    }

    setMode(mode) {
        return MODES.indexOf(mode) >= 0 && this.set('mapHostMode', HOST_MODES[mode]);
    }

    /* the full-screen picture (patchd's fullview) is wanted for both modes that host the map */
    /* the overlays drawn: turned on, with the full-screen map */
    overlaysOn() {
        return this.get('enabled') === true && this.mode() === 'full';
    }

    wantsFullview() {
        return this.mode() !== 'standard' && !this._off;
    }

    /* Show on: Off: nothing on the cluster at all, the overlays and the full-screen map included (the engine
     * stopped); back as set when it is on again */
    setOff(off) {
        off = Boolean(off);
        if (off === Boolean(this._off)) return;
        this._off = off;
        this._log.info(`cockpit: ${off ? 'off with the map (Show on: Off)' : 'on again with the map'}`);
        this._sync();
        this.emit('change');
    }

    /* Cockpit+'s position studio: the chosen overlay moved by its step (2, 10 or 30 px) within its range */
    position() {
        const { POSITIONS } = require('./cockpit_pages.js');
        const target = POSITIONS[this.get('posTarget')] ? this.get('posTarget') : 'turn_card';
        const p = POSITIONS[target];
        const n = Number(this.get('posStep'));
        return { target, p, step: n === 2 || n === 10 || n === 30 ? n : 10,
            x: Math.round(Number(this.get(p.x)) || 0), y: Math.round(Number(this.get(p.y)) || 0) };
    }

    nudge(dx, dy) {
        const c = this.position();
        if (dx) this.set(c.p.x, Math.max(c.p.minX, Math.min(c.p.maxX, c.x + dx * c.step)));
        if (dy) this.set(c.p.y, Math.max(c.p.minY, Math.min(c.p.maxY, c.y + dy * c.step)));
    }

    resetPosition(all) {
        const { POSITIONS } = require('./cockpit_pages.js');
        (all ? Object.keys(POSITIONS) : [this.position().target]).forEach((k) => {
            this.set(POSITIONS[k].x, 0);
            this.set(POSITIONS[k].y, 0);
        });
    }

    /* Cockpit+'s alert previews (30 s on the cluster); null clears it. Only while the engine runs. */
    previewAlert(key) {
        if (!this._state || typeof this._state.setAlertPreview !== 'function') return false;
        this._state.setAlertPreview(key || null, Date.now());
        try { this._state.tick(Date.now(), true); } catch (e) { this._log.warn(`cockpit: preview: ${e.message}`); }
        this.emit('change');
        return true;
    }

    alertPreview() {
        const s = this._state;
        return s && s.alertPreviewKey && s.alertPreviewUntilMs > Date.now() ?
            { key: s.alertPreviewKey, seconds: Math.ceil((s.alertPreviewUntilMs - Date.now()) / 1000) } : null;
    }

    wanted() {
        return Boolean(this._spec) && !this._off && this.mode() !== 'standard';
    }

    /* the engine wanted and allowed to run (not held after crashes) */
    _runnable() {
        return this.wanted() && !this.held;
    }

    running() {
        return Boolean(this._state);
    }

    stop() {
        if (!this._state) return;
        try { this._state.cleanup(); } catch (e) { this._log.warn(`cockpit: stop: ${e.message}`); }
        this._state = null;
        try { fs.unlinkSync(this._marker); } catch (e) { /* none */ }
        this._log.info('cockpit: engine stopped');
    }

    _values() {
        const v = {};
        this._defs.forEach((d) => { v[d.key] = this.get(d.key); });
        Object.assign(v, FIXED);
        const lang = String(this._language() || 'en');
        v.uiLanguage = /^zh-(TW|HK|MO)/i.test(lang) ? 'zh-TW' : (/^zh/i.test(lang) ? 'zh-CN' : 'en');
        /* the overlays go with the full-screen map only */
        if (!this.overlaysOn()) Object.assign(v, OVERLAYS_OFF);
        v.enabled = this.wanted();
        return v;
    }

    _valid(d, value) {
        if (d.type === 'bool') return value === true || value === false;
        if (d.type === 'choice') return d.options.some((o) => o.value === value);
        if (d.type === 'number') {
            return typeof value === 'number' && isFinite(value) && (d.min === undefined || value >= d.min) &&
                (d.max === undefined || value <= d.max);
        }
        return false;
    }

    _save() {
        try {
            fs.writeFileSync(`${this._file}.tmp`, JSON.stringify(this._stored, null, 1));
            fs.renameSync(`${this._file}.tmp`, this._file);
        } catch (e) {
            this._log.warn(`cockpit: ${this._file}: ${e.message}`);
        }
    }

    /* what the engine's renderer is doing, one line for the logs: its link to cluster-render and the map's hosting */
    diag() {
        const r = this._state && this._state.renderer;
        if (!r) return 'renderer: none';
        const f = (k) => (r[k] === undefined || r[k] === '' ? '-' : String(r[k]));
        let locked = '-';
        try { const m = this._state.computeModel(Date.now()); locked = String(Boolean(m.telemetry && m.telemetry.carLocked)) + ' (PWF ' + (m.telemetry && m.telemetry.carCond) + ')'; } catch (e) { /* none */ }
        return `renderer: connected ${f('connected')}, ready ${f('ready')}, hostMask ${f('crHostMask')}, canPanel ${typeof r.canUsePanel === 'function' ? r.canUsePanel() : '-'}, ` +
            `slot ${r.slotStatus ? r.slotStatus.panelSlot : '-'}, mode ${f('userMapMode')} -> ${f('hostModeActive')}, hosting ${f('hostingState')} ${f('hostingReason')}, ` +
            `into ${f('mapHostedInto')}, map target ${f('mapTargetState')} ${f('mapTargetReason')}, locked ${locked}`;
    }

    /* the engine loaded while wanted, stopped when not */
    _sync() {
        if (!this._runnable()) {
            this.stop();
            return;
        }
        if (this._state) return;
        try {
            fs.writeFileSync(this._marker, JSON.stringify({ startedAt: Date.now(), crashes: this._crashes }));
        } catch (e) { /* no guard without a data folder */ }
        try {
            const rt = this._load(path.join(this._dir, 'runtime.js'));
            const signals = this._load(path.join(this._dir, 'kit', 'signals.js'));
            this._state = rt.createBackgroundRuntime({
                settings: this._settings, log: this._log, dataDir: this._dataDir, spec: this._spec, signals,
                reportSystemLanguage() {}, onSystemLanguageChange() {},
            });
            this._log.info(`cockpit: engine running (${this.mode()}, overlays ${this.get('enabled') ? 'on' : 'off'})`);
        } catch (e) {
            this._state = null;
            try { fs.unlinkSync(this._marker); } catch (e2) { /* none */ }
            this._log.warn(`cockpit: engine did not start: ${e && e.stack || e}`);
        }
    }
}

module.exports = { CockpitHost, MODES, HOST_MODES, LEFT_OUT, FIXED, CRASHES, specSettings };
