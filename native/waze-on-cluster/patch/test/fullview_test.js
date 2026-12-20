#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 eroobeeroo
/* This fork's full-screen map (from Hyperionism's Cockpit+): the CarPlay plan's 1632x720 at 207x92 mm and its
 * centre safe area, recognised as this tool's; patchd's {"cmd":"fullview","on":0|1} leaves or removes
 * state/fullview, refuses a bad value, says fullview in its status and, with no enabled CarPlay plan, plans
 * nothing (replan false). (patchd harness as patchd_wazeturns_test.js's.) */
'use strict';
var cp = require('child_process');
var fs = require('fs');
var net = require('net');
var path = require('path');
var tmp = require('./tmp.js');
var carplay = require('../carplay_patch.js');

var passed = 0, total = 0;
function ok(name, cond) { total++; if (cond) passed++; process.stdout.write((cond ? 'ok   ' : 'FAIL ') + name + '\n'); }

/* ---- the plan's geometry ---- */
var g = carplay.resFor('high', '1632x720', '560x500+536+110', false);
ok('--res 1632x720: 207x92 mm, the centre safe area', g.w === 1632 && g.h === 720 && g.mmw === 207 && g.mmh === 92 &&
    g.safew === 560 && g.safeh === 500 && g.safex === 536 && g.safey === 110);
g = carplay.resFor('high', '1280x480', undefined, false);
ok('another --res keeps the map\'s 138x61 mm', g.mmw === 138 && g.mmh === 61);
g = carplay.resFor('high', undefined, undefined, false);
ok('no --res: 1088x480 at 138x61 mm', g.w === 1088 && g.h === 480 && g.mmw === 138 && g.mmh === 61);
function stateOf(geom) {
    var r = { ok: true, mm: 0, px: 8, safe1: 16, safe2: 24 }, buf = Buffer.alloc(32);
    buf.writeUInt32LE(geom.mmw, 0); buf.writeUInt32LE(geom.mmh, 4); buf.writeUInt32LE(geom.w, 8); buf.writeUInt32LE(geom.h, 12);
    buf.writeUInt16LE(0, 16); buf.writeUInt16LE(0, 18); buf.writeUInt32LE(geom.safew, 20);
    buf.writeUInt32LE(geom.safeh, 24); buf.writeUInt16LE(geom.safex, 28); buf.writeUInt16LE(geom.safey, 30);
    return carplay.resState(buf, r).state;
}
ok('1632x720 at 207x92 mm reads as patched', stateOf(carplay.resFor('high', '1632x720', '560x500+536+110', false)) === 'patched');
ok('1088x480 at 138x61 mm still reads as patched', stateOf(carplay.resFor('high', undefined, undefined, false)) === 'patched');
ok('1632x720 at another physical size is not ours', stateOf({ w: 1632, h: 720, mmw: 300, mmh: 120, safew: 560, safeh: 500, safex: 536, safey: 110 }) === 'original');
ok('another size at 207x92 mm is not ours', stateOf({ w: 1280, h: 480, mmw: 207, mmh: 92, safew: 560, safeh: 400, safex: 360, safey: 40 }) === 'original');

/* ---- patchd's switch ---- */
var PATCHD = path.join(__dirname, '..', 'patchd.js');
var dir = tmp.dir();
var SOCK = path.join(dir, 'sock', 'patch.sock');
var SYSTEMCTL = path.join(dir, 'systemctl');
fs.writeFileSync(SYSTEMCTL, '#!/bin/sh\nexit 0\n', { mode: 493 });
fs.writeFileSync(path.join(dir, 'waze-on-cluster.local.conf'), '');
var FLAG = path.join(dir, 'state', 'fullview');
var ENV = Object.assign({}, process.env, {
    WOC_PATCH_SOCK: SOCK, WOC_PATCH_GROUP: '', WOC_LOCAL_CONF: path.join(dir, 'waze-on-cluster.local.conf'), WOC_STATE_DIR: dir,
    WOC_CARPLAY: path.join(dir, 'no-carplay'), WOC_STREAM_STATE: path.join(dir, 'no-stream.json'),
    WOC_RESYNC_FILE: path.join(dir, 'resync.json'), WOC_RECMGR_CONF: path.join(dir, 'no-recmgr'),
    WOC_RECMGR_AT_BOOT: path.join(dir, 'no-recmgr-at-boot.json'), WOC_PROC_STAT: path.join(dir, 'no-stat'),
    WOC_BOOT_ID: path.join(dir, 'no-boot-id'), WOC_MOUNT: path.join(dir, 'no-mount'), WOC_PROC_MOUNTS: path.join(dir, 'no-mounts'),
    WOC_CAPTURE_SOCK: path.join(dir, 'no-capture.sock'), WOC_DLT_RECEIVE: path.join(dir, 'no-dlt-receive'),
    WOC_DLT_RETRY_MS: '600000', WOC_REMOUNT_LOCK: path.join(dir, 'remount.lock'), WOC_SYSTEMCTL: SYSTEMCTL,
});
var out = '';
var p = cp.spawn(process.execPath, [PATCHD], { env: ENV, stdio: ['ignore', 'pipe', 'pipe'] });
p.stdout.on('data', function (d) { out += d; });
p.stderr.on('data', function (d) { out += d; });
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function ask(obj, ev) {
    return new Promise(function (resolve, reject) {
        var s = net.connect(SOCK), buf = '';
        s.setEncoding('utf8');
        s.on('connect', function () { s.write(JSON.stringify(obj) + '\n'); });
        s.on('data', function (d) {
            buf += d;
            buf.split('\n').forEach(function (l) {
                var m = null;
                try { m = JSON.parse(l); } catch (e) {}
                if (m && m.ev === ev) { s.end(); resolve(m); }
            });
        });
        s.on('error', reject);
        setTimeout(function () { reject(new Error('no ' + ev)); }, 8000);
    });
}

(async function () {
    for (var t = 0; t < 5000 && out.split('patchd listening').length < 2; t += 50) await sleep(50);
    var st = await ask({ cmd: 'status' }, 'status');
    ok('status at the start: fullview 0, no file', st.fullview === 0 && !fs.existsSync(FLAG));
    var r = await ask({ cmd: 'fullview', on: 'yes' }, 'fullview-reply');
    ok('a bad value: refused, nothing changed', !r.ok && /0 or 1/.test(r.reason) && !fs.existsSync(FLAG));
    r = await ask({ cmd: 'fullview', on: 1 }, 'fullview-reply');
    ok('on: the file there, no CarPlay plan to make again', r.ok && r.on === 1 && r.replan === false && fs.existsSync(FLAG));
    st = await ask({ cmd: 'status' }, 'status');
    ok('status: fullview 1', st.fullview === 1);
    r = await ask({ cmd: 'fullview', on: 0 }, 'fullview-reply');
    ok('off: the file gone', r.ok && r.on === 0 && !fs.existsSync(FLAG));
    r = await ask({ cmd: 'fullview', on: 0 }, 'fullview-reply');
    ok('off again: fine, still off', r.ok && r.on === 0);
    ok('logged, from the next start', /full-screen map on \(from the next start\)/.test(out) && /full-screen map off/.test(out));
})().catch(function (e) {
    ok('no error: ' + e.message, false);
}).then(function () {
    p.kill();
    try { fs.rmSync ? fs.rmSync(dir, { recursive: true, force: true }) : null; } catch (e) {}
    process.stdout.write(passed + '/' + total + ' passed\n');
    if (passed !== total) { process.stdout.write(out); process.exitCode = 1; }
});
