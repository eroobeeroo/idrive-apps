'use strict';
/**
 * app_log - the app's own log, kept so it can be read off the car without a
 * phone: every line the app (and the cluster overlays' engine) logs, with
 * the time, also goes to data/app-log.txt; the run before this one is kept
 * as app-log.prev.txt, so a run that crashed can still be read after the
 * app starts again. Memory use is logged every MEM_MS.
 *
 * qrPages() packs the logs into texts for QR codes: a header (version,
 * time, memory, what the overlays are doing), this run's last lines, the
 * last run's, and the tool's logs where the app may read them, deflated and
 * split into codes of CHARS bytes each (QR byte mode), each "WOC k/N" then
 * a line break then its part. Joined in order they give the text (raw
 * deflate). The SDK's chatter is left out of the codes.
 * PER_IMAGE codes show side by side, one picture a press.
 *
 *   const appLog = new AppLog({ dataDir });
 *   appLog.tee(logger)        logger's info, warn and error also logged here
 *   appLog.qrPages(header)    [text, ...]
 *
 * Node 8; no dependencies.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const FILE = 'app-log.txt';
const PREV = 'app-log.prev.txt';
const MAX_BYTES = 262144;      /* the file, cut to its last half past this */
const MEM_MS = 30000;
const CHARS = 270;             /* bytes per QR code, raw (byte mode): version 12 at ECC medium, as 250 base64 characters were */
const TAILS = { head: 1536, current: 6144, previous: 3072, tool: 1536 };
const PER_IMAGE = 3;           /* codes side by side in one picture, one picture a press */
/* the SDK's chatter, left out of the codes so the app's and the engine's own
 * lines fit (the file keeps them) */
const NOISE = /RhmiApplication::sendCachedUpdates|RhmiApplication#onRecieve|HeartbeatProvider::fireHeartbeatEvent|BIND OK: |ResourceBundle::createResourceHandles/;
/* the tool's logs, where the app may read them (each skipped if not) */
const TOOL_LOGS = ['/var/opt/waze-on-cluster/log/cluster-render.log', '/var/opt/waze-on-cluster/log/waze-on-cluster.log',
    '/var/opt/waze-on-cluster/log/patchd.log', '/var/opt/waze-on-cluster/log/wazeturns.log'];

function stamp(d) {
    const p = (n, w) => String(n).padStart(w || 2, '0');
    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

/* the last bytes of file's lines that are not noise */
function quietTail(file, bytes) {
    const s = tail(file, bytes * 6);
    if (s == null) return null;
    /* an info line of the SDK's chatter goes; a warning or error stays, with the stack lines under it */
    let dropping = false;
    const keep = s.split('\n').filter((l) => {
        if (/^ /.test(l)) return !dropping;
        dropping = / I /.test(l.slice(18, 21)) && NOISE.test(l);
        return !dropping;
    }).join('\n');
    return keep.length > bytes ? keep.slice(keep.indexOf('\n', keep.length - bytes) + 1) : keep;
}

/* the first bytes of file's lines that are not noise (the start: the engine's and the renderer's first lines) */
function quietHead(file, bytes) {
    let s;
    try { s = fs.readFileSync(file, 'utf8').slice(0, bytes * 8); } catch (e) { return null; }
    const keep = s.split('\n').filter((l) => !(/ I /.test(l.slice(18, 21)) && NOISE.test(l)) && !/BIND OK|OnlineApp::|Initializ|ProvisioningNotifier|EntryPoint/.test(l)).join('\n');
    return keep.slice(0, bytes);
}

function tail(file, bytes) {
    let fd = null;
    try {
        fd = fs.openSync(file, 'r');
        const size = fs.fstatSync(fd).size;
        const n = Math.min(size, bytes);
        const buf = Buffer.alloc(n);
        fs.readSync(fd, buf, 0, n, size - n);
        const s = buf.toString('utf8');
        return n < size ? s.slice(s.indexOf('\n') + 1) : s;
    } catch (e) {
        return null;
    } finally {
        if (fd !== null) try { fs.closeSync(fd); } catch (e) { /* closed */ }
    }
}

class AppLog {
    constructor(opts) {
        this._dir = opts.dataDir;
        this._file = path.join(this._dir, FILE);
        this._prev = path.join(this._dir, PREV);
        this._mem = null;
        try {
            if (fs.existsSync(this._file)) fs.renameSync(this._file, this._prev);
        } catch (e) { /* no last run kept */ }
        this.line('I', `app log started (pid ${process.pid})`);
        this._mem = setInterval(() => this.memory(), opts.memMs || MEM_MS);
        if (this._mem.unref) this._mem.unref();
    }

    line(level, msg) {
        const text = `${stamp(new Date())} ${level} ${String(msg).replace(/\n/g, '\n    ')}\n`;
        try {
            fs.appendFileSync(this._file, text);
            if (fs.statSync(this._file).size > MAX_BYTES) {
                const keep = tail(this._file, MAX_BYTES / 2) || '';
                fs.writeFileSync(this._file, keep);
            }
        } catch (e) { /* a full or read-only disk: the app goes on without it */ }
    }

    memory() {
        const m = process.memoryUsage();
        const mb = (n) => (n / 1048576).toFixed(0);
        this.line('I', `memory: rss ${mb(m.rss)} MB, heap ${mb(m.heapUsed)}/${mb(m.heapTotal)} MB, external ${mb(m.external || 0)} MB`);
    }

    /* logger's info, warn and error (debug too, if it has one) also logged here; returns logger */
    tee(logger) {
        ['debug', 'info', 'warn', 'error'].forEach((k) => {
            const orig = logger[k];
            if (typeof orig !== 'function') return;
            const level = k[0].toUpperCase();
            logger[k] = (...args) => {
                if (k !== 'debug') this.line(level, args.map((a) => (a instanceof Error ? a.stack : String(a))).join(' '));
                return orig.apply(logger, args);
            };
        });
        return logger;
    }

    text(header) {
        const parts = [`== Maps on cluster logs ==\n${header || ''}\n`];
        const add = (title, body) => { if (body) parts.push(`\n== ${title} ==\n${body}`); };
        add('this run (first lines)', quietHead(this._file, TAILS.head));
        add('this run (last lines)', quietTail(this._file, TAILS.current));
        add('the run before (last lines)', quietTail(this._prev, TAILS.previous));
        TOOL_LOGS.forEach((f) => add(path.basename(f), tail(f, TAILS.tool)));
        return parts.join('');
    }

    /* the logs as QR codes' bytes, each "WOC k/N\n" + its part of the raw deflate, as latin1 strings (one char a byte) */
    qrPages(header) {
        const z = zlib.deflateRawSync(Buffer.from(this.text(header), 'utf8'), { level: 9 });
        const n = Math.max(1, Math.ceil(z.length / CHARS));
        const pages = [];
        for (let i = 0; i < n; i++) pages.push(`WOC ${i + 1}/${n}\n${z.slice(i * CHARS, (i + 1) * CHARS).toString('latin1')}`);
        return pages;
    }

    stop() {
        if (this._mem) clearInterval(this._mem);
        this._mem = null;
    }
}

module.exports = { AppLog, CHARS, PER_IMAGE, QR_SIDE: 410, tail, quietTail };
