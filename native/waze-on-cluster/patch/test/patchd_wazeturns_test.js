#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 eroobeeroo
/* patchd's {"cmd":"waze-turns","on":0|1} (Waze turns on the HUD): on leaves state/waze_turns and starts both
 * units, off removes it and stops them (systemctl here a script that records its arguments); a bad value is
 * refused and nothing changes; status says waze_turns. (Harness as patchd_hud_test.js's.) */
'use strict';
var assert = require('assert');
var cp = require('child_process');
var fs = require('fs');
var net = require('net');
var path = require('path');
var tmp = require('./tmp.js');

var PATCHD = path.join(__dirname, '..', 'patchd.js');
var dir = tmp.dir();
var SOCK = path.join(dir, 'sock', 'patch.sock');
var CALLS = path.join(dir, 'systemctl.calls');
var SYSTEMCTL = path.join(dir, 'systemctl');
fs.writeFileSync(SYSTEMCTL, '#!/bin/sh\necho "$*" >> ' + JSON.stringify(CALLS) + '\nexit 0\n', { mode: 493 });
fs.writeFileSync(path.join(dir, 'waze-on-cluster.local.conf'), '');
var FLAG = path.join(dir, 'state', 'waze_turns');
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
var passed = 0, total = 0;
function ok(name, cond) { total++; if (cond) passed++; process.stdout.write((cond ? 'ok   ' : 'FAIL ') + name + '\n'); }
var calls = function () { try { return fs.readFileSync(CALLS, 'utf8').trim().split('\n').filter(Boolean); } catch (e) { return []; } };
var UNITS = 'waze-on-cluster-wazeturns.service waze-on-cluster-hudguide.service';

(async function () {
    for (var t = 0; t < 5000 && out.split('patchd listening').length < 2; t += 50) await sleep(50);
    var st = await ask({ cmd: 'status' }, 'status');
    ok('status at the start: waze_turns 0, no file', st.waze_turns === 0 && !fs.existsSync(FLAG));
    var r = await ask({ cmd: 'waze-turns', on: 2 }, 'waze-turns-reply');
    ok('a bad value: refused, nothing changed, systemctl not run', !r.ok && /0 or 1/.test(r.reason) && !fs.existsSync(FLAG) &&
        calls().filter(function (c) { return /wazeturns/.test(c); }).length === 0);
    r = await ask({ cmd: 'waze-turns', on: 1 }, 'waze-turns-reply');
    ok('on: the file there, both units started, the reply says on', r.ok && r.on === 1 && fs.existsSync(FLAG) &&
        calls().indexOf('start ' + UNITS) >= 0);
    st = await ask({ cmd: 'status' }, 'status');
    ok('status: waze_turns 1', st.waze_turns === 1);
    r = await ask({ cmd: 'waze-turns', on: 0 }, 'waze-turns-reply');
    ok('off: the file gone, both units stopped', r.ok && r.on === 0 && !fs.existsSync(FLAG) && calls().indexOf('stop ' + UNITS) >= 0);
    r = await ask({ cmd: 'waze-turns', on: 0 }, 'waze-turns-reply');
    ok('off again: fine, still off', r.ok && r.on === 0);
    assert.ok(/waze turns on/.test(out) && /waze turns off/.test(out), 'logged');
    ok('both logged', true);
})().catch(function (e) {
    ok('no error: ' + e.message, false);
}).then(function () {
    p.kill();
    try { fs.rmSync ? fs.rmSync(dir, { recursive: true, force: true }) : null; } catch (e) {}
    process.stdout.write(passed + '/' + total + ' passed\n');
    if (passed !== total) { process.stdout.write(out); process.exitCode = 1; }
});
