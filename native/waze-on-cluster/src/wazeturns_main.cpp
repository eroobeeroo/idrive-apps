// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 eroobeeroo
/* woc-wazeturns: Waze's next turn on BMW's own HUD arrows, for Maps on cluster's "Waze turns" setting.
 *
 * Waze sends CarPlay no route guidance, so the HUD shows no arrow for it. This reads Waze's turn card from the
 * centre screen (the unit's winston-grabber, a few frames a second) with JustAnotherPU's reader (hud_arrows.h,
 * hud_banner.h, screen_grab.h, from JustAnotherPU/waze-hud 1.2.0, card only: hud_reader = card) and writes the
 * turn to /run/woc-wazeturns/hud.json; woc-hudguide (patch/wazeturns.js) hands it to the navigation's
 * ProjectedModeGuiding as carplay does for Apple Maps and Google Maps. Apart from waze-on-cluster's video:
 * nothing here touches the cluster map.
 *
 * Off unless patchd's "waze-turns" command turned it on (it enables and starts the units). The distance and
 * the street need glyph templates in /var/opt/waze-on-cluster/hud-templates, made from your own copy of SF Pro
 * (tools/hud_font_templates.py); without them the arrow shows alone.
 *
 *   woc-wazeturns            run until SIGTERM
 *   woc-wazeturns --check    print "wazeturns" and exit (the units check the binary runs) */
#include <errno.h>
#include <signal.h>
#include <string.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

#include <algorithm>
#include <cstdio>
#include <memory>
#include <vector>

#include "hud_arrows.h"
#include "log.h"

using namespace woc;

static volatile sig_atomic_t g_stop = 0;
static void on_signal(int) { g_stop = 1; }

static int64_t mono_ms()
{
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (int64_t)ts.tv_sec * 1000 + ts.tv_nsec / 1000000;
}

/* The card reader's settings, as JustAnotherPU's jap-waze-on-cluster.conf ships them (1.2.0); Rect is x, y, w, h. */
static HudConfig card_config()
{
    HudConfig hc;
    hc.reader = "card";
    hc.card = true;
    hc.card_cfg.icon = Rect{150, 26, 85, 90};
    hc.card_cfg.dist = Rect{236, 40, 320, 60};
    hc.card_cfg.plain = Rect{580, 30, 80, 80};
    hc.card_cfg.street = Rect{150, 114, 510, 60};
    hc.card_roi = Rect{120, 0, 580, 220};
    unsigned x0 = ~0u, y0 = ~0u, x1 = 0, y1 = 0;   /* the grabber converts only what the reader reads */
    for (const Rect &r : {hc.card_cfg.icon, hc.card_cfg.dist, hc.card_cfg.plain, hc.card_cfg.street, hc.card_roi}) {
        x0 = std::min(x0, r.x), y0 = std::min(y0, r.y);
        x1 = std::max(x1, r.x + r.w), y1 = std::max(y1, r.y + r.h);
    }
    hc.grab.crop_x = x0, hc.grab.crop_y = y0, hc.grab.crop_w = x1 - x0, hc.grab.crop_h = y1 - y0;
    hc.min_score = 0.60f;
    hc.sample_ms = 250;
    hc.stable = 2;
    hc.geo.ahead = RouteBounds();   /* no trace of the cluster map: none is read here */
    return hc;
}

int main(int argc, char **argv)
{
    if (argc > 1 && strcmp(argv[1], "--check") == 0) {
        std::puts("wazeturns");
        return 0;
    }
    struct sigaction sa;
    memset(&sa, 0, sizeof sa);
    sa.sa_handler = on_signal;
    sigaction(SIGTERM, &sa, nullptr);
    sigaction(SIGINT, &sa, nullptr);
    signal(SIGPIPE, SIG_IGN);
    mkdir("/run/woc-wazeturns", 0755);
    if (access("/var/opt/waze-on-cluster/log", W_OK) == 0)
        cld::log_to_file("/var/opt/waze-on-cluster/log/wazeturns.log", 256 * 1024, "woc-wazeturns", "1");

    HudConfig hc = card_config();
    std::unique_ptr<HudBackend> be(new NativeGuidanceHud("/run/woc-wazeturns/hud.json"));
    HudArrows hud(hc, std::move(be));
    /* sample() takes a cluster frame for the map readers; card only, none is read: a small black one */
    const unsigned fw = 64, fh = 32;
    std::vector<uint8_t> frame(fw * fh * 3 / 2, 0);
    int64_t now = mono_ms();
    hud.set_active(true, now);
    hud.set_stream(true, now);
    log_info("wazeturns: reading Waze's turn card on the centre screen for the HUD");
    int64_t reported = now;
    while (!g_stop) {
        now = mono_ms();
        hud.sample(frame.data(), fw, fh, now);
        hud.backend()->poll(now);
        if (now - reported >= 60000) {
            reported = now;
            log_info("wazeturns: %s", hud.report().c_str());
        }
        usleep(50 * 1000);
    }
    hud.set_active(false, mono_ms());   /* an empty turn: woc-hudguide clears the HUD */
    hud.backend()->poll(mono_ms() + 1000);
    log_info("wazeturns: stopped");
    return 0;
}
