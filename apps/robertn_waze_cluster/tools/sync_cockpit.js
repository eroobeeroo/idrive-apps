'use strict';
/**
 * Copies Cockpit+'s overlay engine into the package (package/cockpit/), from a
 * checkout of eroobeeroo's fork of Hyperionism's Cockpit+
 * (github.com/eroobeeroo/idrive7-cockpit-plus, GPL-3.0):
 *
 *   node tools/sync_cockpit.js <cockpit-plus checkout>
 *
 * The engine is what Cockpit+'s runtime.js requires (its signal hub,
 * trackers and overlay renderer, without the kit's RHMI layer) laid out as
 * Cockpit+'s own build lays out an app: its files at cockpit/, the kit's at
 * cockpit/kit/. The cluster renderer's client comes from this repository
 * (native/cluster-render/js), not Cockpit+'s copy. The app loads the engine
 * from there with Node's require only while a Cockpit+ mode or overlay is
 * on (src/cockpit_host.js), so it is not in the app's bundle.
 *
 * Writes cockpit/UPSTREAM (the checkout's commit) and NOTICE (the bundled
 * licences). Node 8; no dependencies.
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const HERE = path.join(__dirname, '..');
const REPO = path.join(HERE, '..', '..');
const OUT = path.join(HERE, 'package', 'cockpit');
const CLIENT = path.join(REPO, 'native', 'cluster-render', 'js', 'cluster_render_client.js');

/* kit files the host hands the engine (ctx.signals) beside what it requires */
const KIT_EXTRA = ['signals.js'];
/* Cockpit+'s HUD navigation stays out (the HUD is Maps on cluster's Waze turns); its files still go along, as
 * overlay_renderer.js requires them, and the host keeps Cockpit+ off the HUD. */

function rmrf(p) {
    if (!fs.existsSync(p)) return;
    if (fs.statSync(p).isDirectory()) {
        fs.readdirSync(p).forEach((f) => rmrf(path.join(p, f)));
        fs.rmdirSync(p);
    } else {
        fs.unlinkSync(p);
    }
}

function mkdirp(p) {
    if (fs.existsSync(p)) return;
    mkdirp(path.dirname(p));
    fs.mkdirSync(p);
}

function copy(from, to) {
    mkdirp(path.dirname(to));
    fs.writeFileSync(to, fs.readFileSync(from));
}

/* The engine's files: [source, path under cockpit/], from runtime.js's requires. */
function engineFiles(root) {
    const app = path.join(root, 'apps', 'id7_cockpit_plus');
    const vendor = path.join(root, 'vendor', 'cauliflowermossgrape-idrive7-apps');
    const kit = path.join(vendor, 'kit', 'runtime');
    const spec = JSON.parse(fs.readFileSync(path.join(app, 'app.json'), 'utf8'));
    const vf = spec.vendorFiles || {};
    const out = new Map();
    const todo = [[path.join(app, 'runtime.js'), 'runtime.js']];
    KIT_EXTRA.forEach((f) => todo.push([path.join(kit, f), path.join('kit', f)]));
    const resolve = (from, rel, req) => {
        const fromKit = rel.indexOf('kit' + path.sep) === 0;
        const fromRedline = from.indexOf(path.join(vendor, 'apps', 'redline')) === 0;
        let src;
        let dst;
        const name = req.replace(/^\.\//, '');
        if (!fromKit && req.indexOf('./kit/') === 0) {
            src = path.join(kit, req.slice(6));
            dst = path.join('kit', req.slice(6));
        } else if (!fromKit && !fromRedline && (vf[name + '.js'] || vf[name])) {
            const key = vf[name + '.js'] ? name + '.js' : name;
            src = path.join(vendor, vf[key]);
            dst = key;
        } else {
            src = path.join(path.dirname(from), req);
            dst = path.join(path.dirname(rel), req);
        }
        for (const ext of ['', '.js', '.json']) {
            if (fs.existsSync(src + ext) && fs.statSync(src + ext).isFile()) {
                return [src + ext, path.normalize(dst + (dst.slice(-ext.length) === ext ? '' : ext))];
            }
        }
        throw new Error(`${rel} requires ${req}: not found at ${src}`);
    };
    while (todo.length) {
        const [src, rel] = todo.shift();
        if (out.has(rel)) continue;
        out.set(rel, src);
        if (!/\.js$/.test(rel)) continue;
        const text = fs.readFileSync(src, 'utf8');
        const re = /require\(\s*'(\.[^']+)'\s*\)/g;
        let m;
        while ((m = re.exec(text))) {
            const line = text.slice(text.lastIndexOf('\n', m.index) + 1, text.indexOf('\n', m.index));
            try {
                todo.push(resolve(src, rel, m[1]));
            } catch (e) {
                if (!/^\s*try\s*\{/.test(line)) throw e;   /* an optional require (try { require(...) } catch) */
            }
        }
    }
    /* the fonts the kit and bmw_font.js read from disk, the spec the host reads (signals, DIDs) */
    fs.readdirSync(path.join(kit, 'fonts')).filter((f) => !/barlow|NotoSansSC/i.test(f))
        .forEach((f) => out.set(path.join('kit', 'fonts', f), path.join(kit, 'fonts', f)));
    ['latin_auto.pack', 'cjk_gothic.pack'].forEach((f) => out.set(f, path.join(app, f)));
    out.set('cockpit-spec.json', path.join(app, 'app.json'));
    out.set('LICENSE', path.join(root, 'LICENSE'));
    out.set('cluster_render_client.js', CLIENT);
    return { files: out, spec };
}

/* Cockpit+'s signals (its app.json "signals", as its kit's manifest_for reads them) merged into the package's
 * SOME/IP manifest: interfaces added, fields, methods and broadcasts joined; nothing the app had is taken away. */
function mergeManifest(spec) {
    const file = path.join(HERE, 'package', 'manifest.json');
    const m = JSON.parse(fs.readFileSync(file, 'utf8'));
    const proxies = m.proxies;
    const added = [];
    Object.keys(spec.signals || {}).forEach((iface) => {
        const fields = spec.signals[iface];
        const want = { instances: (fields && fields._instances) || '1' };
        const attrs = {};
        Object.keys(fields || {}).filter((k) => k[0] !== '_').forEach((k) => { attrs[k] = fields[k]; });
        if (Object.keys(attrs).length) want.attributes = attrs;
        if (fields && fields._methods) want.methods = fields._methods.slice();
        if (fields && fields._broadcasts) want.broadcasts = fields._broadcasts.slice();
        const cur = proxies[iface];
        if (cur === '*') return;
        if (!cur) {
            proxies[iface] = want;
            added.push(iface);
            return;
        }
        const inst = [].concat(cur.instances || []);
        [].concat(want.instances).forEach((i) => { if (inst.indexOf(i) < 0) inst.push(i); });
        cur.instances = inst.length === 1 && !Array.isArray(cur.instances) ? inst[0] : inst;
        if (want.attributes) {
            cur.attributes = cur.attributes || {};
            Object.keys(want.attributes).forEach((k) => {
                const a = (cur.attributes[k] || '') + want.attributes[k];
                cur.attributes[k] = ['r', 's'].filter((c) => a.indexOf(c) >= 0).join('');
            });
        }
        ['methods', 'broadcasts'].forEach((key) => {
            if (!want[key]) return;
            cur[key] = cur[key] || [];
            want[key].forEach((x) => { if (cur[key].indexOf(x) < 0) cur[key].push(x); });
        });
    });
    fs.writeFileSync(file, JSON.stringify(m, null, 2) + '\n');
    return added;
}

function main() {
    const root = process.argv[2] && path.resolve(process.argv[2]);
    if (!root || !fs.existsSync(path.join(root, 'apps', 'id7_cockpit_plus', 'runtime.js'))) {
        throw new Error('usage: node tools/sync_cockpit.js <checkout of eroobeeroo/idrive7-cockpit-plus>');
    }
    const { files, spec } = engineFiles(root);
    rmrf(OUT);
    files.forEach((src, rel) => copy(src, path.join(OUT, rel)));
    let commit = 'unknown';
    try { commit = cp.execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch (e) { /* not a git checkout */ }
    fs.writeFileSync(path.join(OUT, 'UPSTREAM'), `github.com/eroobeeroo/idrive7-cockpit-plus ${commit}\n` +
        `(from github.com/Hyperionism/idrive7-cockpit-plus; app ${spec.id} ${spec.version})\n`);
    const notices = ['Cockpit+ overlay engine, from Hyperionism\'s Cockpit+ (github.com/Hyperionism/idrive7-cockpit-plus),',
        'GNU General Public License v3.0 (LICENSE). Sleep fixes and the host split by eroobeeroo.', '']
        .concat(spec.bundleNotices || [])
        .concat(['- cluster_render_client.js: from this repository (native/cluster-render), MPL-2.0, Robert Nisipeanu.']);
    fs.writeFileSync(path.join(OUT, 'NOTICE'), notices.join('\n') + '\n');
    const added = mergeManifest(spec);
    console.log(JSON.stringify({ commit, files: files.size, interfacesAdded: added.length }, null, 2));
}

try {
    main();
} catch (e) {
    console.error(`sync_cockpit: ${e.message}`);
    process.exitCode = 1;
}
