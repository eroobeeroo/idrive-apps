'use strict';
/**
 * The cluster overlay pages (src/cockpit_pages.js) bound to the Cockpit+ host
 * (src/cockpit_host.js): each checkBox, valueList and slider shows its setting
 * and sets it, buttons open the next page, move an overlay or try an alert,
 * the status rows say what is going on. The app hands in its own helpers, so
 * writes are cached and presses deduplicated as on its other pages.
 *
 *   const ui = new CockpitUi({ host, t, log, app: { component, write, writeCell, setSelected, setEnabled,
 *       press, openState, onVisible } });
 *   ui.names()   every component name the pages need (to look them up)
 *   ui.bind()    after the app has looked them up
 *   ui.render()
 */
const { PAGES, POSITIONS, LITERAL, itemName } = require('./cockpit_pages.js');

const ALERTS = { tpms_low: 'Tyre pressure low', tpms_crit: 'Tyre flat', tpms_hot: 'Tyre hot', gbx_warn: 'Gearbox hot',
    gbx_crit: 'Gearbox too hot', soc12: '12 V battery low', v12: '12 V voltage too low' };
const PREVIEW_IMAGE = 'preview-cluster.png';
const POSITION_NAMES = { turn_card: 'Turn card', turn_card_text: 'Turn card text', eta_pill: 'Arrival time',
    speed_overlay: 'Digital speed', gear_d: 'Gear', cluster_all: 'Readouts around the dials' };

class CockpitUi {
    constructor(opts) {
        this._host = opts.host;
        this._t = opts.t;
        this._log = opts.log;
        this._app = opts.app;
        /* a label in the app's language, a literal one as it is */
        this._w = (w) => (LITERAL.indexOf(w) >= 0 ? w : opts.t(w));
    }

    names() {
        const out = [];
        PAGES.forEach((p) => {
            out.push(`${p.name}Title`, `${p.name}Preview`);
            p.items.forEach((it) => {
                const n = itemName(p, it);
                out.push(n);
            });
        });
        return out;
    }

    /* page key's component names: title, preview, rows */
    pageNames(key) {
        const p = PAGES.find((x) => x.key === key);
        return p ? [`${p.name}Title`].concat(p.items.map((it) => itemName(p, it))) : [];
    }

    states() {
        return PAGES.map((p) => p.state);
    }

    keys() {
        return PAGES.map((p) => p.key);
    }

    _steps(key) {
        const d = this._host.def(key);
        return (d && d.steps) || [];
    }

    bind() {
        const h = this._host;
        PAGES.forEach((p) => p.items.forEach((it) => {
            const name = itemName(p, it);
            const kind = it[0];
            const comp = this._app.component(name);
            if (kind === 'check') {
                this._app.press(name, () => {
                    this._app.forget(`selected:${name}`);
                    h.set(it[1], h.get(it[1]) !== true);
                });
            } else if (kind === 'list') {
                comp.on('action', (ev) => this._app.pressNow(name, () => {
                    this._app.forget(`cell:${name}:SelectedItem`);
                    const choice = it[3][ev && ev.row];
                    if (choice) h.set(it[1], choice[0]);
                    this.render();
                }));
            } else if (kind === 'slider') {
                comp.on('changed', (step) => {
                    const steps = this._steps(it[1]);
                    if (step !== this._app.written(`cell:${name}:0:Value`) && steps[step] !== undefined) {
                        this._app.forget(`cell:${name}:0:Value`);
                        h.set(it[1], steps[step]);
                        setImmediate(() => this.render());
                    }
                });
            } else if (kind === 'open') {
                const target = PAGES.find((x) => x.key === it[1]);
                this._app.press(name, () => this._app.openState(target.state));
            } else if (kind === 'action') {
                this._app.press(name, () => this._action(it[1]));
            }
        }));
    }

    _action(a) {
        const h = this._host;
        const moves = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
        if (moves[a]) h.nudge(moves[a][0], moves[a][1]);
        else if (a === 'resetOne') h.resetPosition(false);
        else if (a === 'resetAll') h.resetPosition(true);
        else if (a === 'clear') h.previewAlert(null);
        else if (ALERTS[a]) h.previewAlert(a);
        this.render();
    }

    _status(s) {
        const h = this._host;
        const t = this._t;
        if (s === 'state') {
            if (!h.wanted()) return t('Off: the standard map, no overlays');
            if (h.held) return t('Stopped after crashing: see Logs');
            const mode = { standard: t('Standard map'), full: t('Full screen between dials'), centre: t('Centre map between dials') }[h.mode()];
            return h.running() ? `${t('On')}: ${mode}${h.get('enabled') ? '' : `, ${t('no overlays')}`}` : t('Not running: see Logs');
        }
        if (s === 'position') {
            const c = h.position();
            const sign = (n) => (n > 0 ? `+${n}` : String(n));
            return `${t(POSITION_NAMES[c.target])}: X ${sign(c.x)}, Y ${sign(c.y)} (${t('step')} ${c.step} px)`;
        }
        if (s === 'alert') {
            if (!h.running()) return t('Turn on the overlays to try the alerts');
            const a = h.alertPreview();
            return a ? `${t('Showing')}: ${t(ALERTS[a.key] || a.key)} (${a.seconds} s)` : t('No alert showing');
        }
        return '';
    }

    /* Only the pages on screen (shown(key)): each write goes to the head unit, and five pages are some 400 of them. A
     * page coming on screen is written in full (the app forgets its cached writes for it first). */
    render(shown) {
        const h = this._host;
        const t = this._t;
        const app = this._app;
        /* each page's preview: the cluster and what the overlays are */
        PAGES.filter((p) => !shown || shown(p.key)).forEach((p) => {
            app.writeCell(`${p.name}Title`, 'Text', t(p.title), 'Text', 0);
            app.writeCell(`${p.name}Preview`, 'Description', t('Speed, trip, media, turn card and arrival time on the cluster, from Cockpit+.'), 'Text', 0);
            app.writeCell(`${p.name}Preview`, 'Illustration', PREVIEW_IMAGE, 'ResourceId', 0);
        });
        PAGES.filter((p) => !shown || shown(p.key)).forEach((p) => p.items.forEach((it) => {
            const name = itemName(p, it);
            const kind = it[0];
            if (kind === 'head') app.write(name, t(it[1]));
            else if (kind === 'open' || kind === 'action') {
                app.write(name, t(it[2]));
                if (kind === 'action' && it[1] !== 'clear' && ALERTS[it[1]]) app.setEnabled(name, h.running());
            } else if (kind === 'status') app.write(name, this._status(it[1]));
            else if (kind === 'check') {
                app.write(name, t(it[2]));
                app.setSelected(name, h.get(it[1]) === true);
            } else if (kind === 'list') {
                const index = Math.max(0, it[3].findIndex((c) => c[0] === h.get(it[1])));
                app.writeCell(name, 'HeaderText', t(it[2]), 'Text');
                it[3].forEach((c, row) => {
                    app.writeCell(name, 'ItemText', this._w(c[1]), 'Text', row);
                    app.writeCell(name, 'ItemSelectionText', this._w(c[1]), 'Text', row);
                });
                app.writeCell(name, 'SelectedItem', index, 'UInt');
            } else if (kind === 'slider') {
                const steps = this._steps(it[1]);
                const v = h.get(it[1]);
                let step = steps.indexOf(v);
                if (step < 0) {   /* a value moved off its steps (positions): the nearest */
                    step = steps.reduce((best, s, i) => (Math.abs(s - v) < Math.abs(steps[best] - v) ? i : best), 0);
                }
                const unit = (h.def(it[1]) || {}).unit === 'degC' ? ' °C' : ' px';
                app.writeCell(name, 'TextDescription', `${t(it[2])}: ${v}${unit}`, 'Text', 0);
                app.writeCell(name, 'Value', step, 'SInt', 0);
            }
        }));
        /* the custom edge fade only when chosen; a turn card's settings only with the turn card, and so on */
        const nav = PAGES.find((x) => x.key === 'nav');
        if (!shown || shown('nav')) app.setEnabled(itemName(nav, ['slider', 'mapBezelFeatherCustomPx']), h.get('mapBezelFeather') === 'custom');
        const ov = PAGES.find((x) => x.key === 'overlays');
        if (!shown || shown('overlays')) {
            ['mediaBackdrop', 'mediaShowAlbum'].forEach((k) => app.setEnabled(itemName(ov, ['check', k]), h.get('widgetMedia') === true));
        }
    }
}

module.exports = { CockpitUi, ALERTS, POSITION_NAMES, POSITIONS };
