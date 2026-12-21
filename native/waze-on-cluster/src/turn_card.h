// SPDX-License-Identifier: GPL-3.0-or-later
/* The turn card: the next manoeuvre (an arrow, the distance to it and the
 * road it leads to) as a small RGBA picture drawn over the cluster map
 * (MapFeed::set_card), below the phone's own UI or over the top of it, as
 * turn_card_setting.h says.
 *
 * The card is kTurnCardW x kTurnCardH, straight alpha: a dark rounded plate,
 * the arrow in its left square, the distance on the first line and the road
 * on the second. With an arrival time, a segment of its own at the right,
 * after a thin grey divider: the time in the distance's bold over the time
 * left in grey; the text left of it ends before the divider. Below the
 * arrow it is compact, kTurnCardCompactH high: the arrow smaller and the
 * distance and road side by side on one line, the segment at its end (the
 * time left after the time only where some of the road still fits). The
 * arrows are drawn as BMW's own are: a heavy white way to go, the roads not
 * taken grey, a right-hand kind the mirror of its left-hand one. The text
 * is antialiased Roboto (card_font.h), accents and all; a line that does
 * not fit ends in an ellipsis. */
#ifndef WOC_TURN_CARD_H
#define WOC_TURN_CARD_H

#include <stdint.h>
#include <string>
#include <vector>

namespace woc {

const unsigned kTurnCardW = 360, kTurnCardH = 56, kTurnCardCompactH = 34;
/* Where the card goes in the 1088x480 map, by its top-left corner: centred
 * on the part the cluster shows in full (x 306-782). On photos of a car's
 * cluster (iDrive 7, Google Maps over CarPlay, 2026-11-21) the map shows
 * from its top row down to about y 453 in the middle, the phone's position
 * arrow's circle spans about y 336-386 and the street name the phone writes
 * under it about y 389-415. Bottom is the compact card, between that name
 * and where the cluster's frame ends the map: a two-line card there (at
 * 392) covered the name, and at 344 the arrow. Top is near the map's top
 * edge: at the top of the phone's safe area (y 72) some 70 rows of map
 * showed above the card. */
const int kTurnCardX = 364, kTurnCardBottomY = 418, kTurnCardTopY = 16;

/* Over a map hosted on the panel (the full-screen map): the card's z in the overlay class, and its top no higher than
 * this on the panel, clear of the cluster's top housing (the clock pod covers the panel's top centre, iDrive 7) */
constexpr int kHostedCardZ = 40;
constexpr int kHostedCardMinY = 120;

/* Where the card is drawn over a map's quad (mx, my, mw x mh on its
 * target), the card cw x ch with its place cx, cy in the picture:
 * - at_size (the picture shown at its size): at cx, cy of it, as it is;
 * - hud (the HUD's map, whatever its size and place): centred at the top
 *   of the map, as large as it is or smaller, to 90% of the map's width;
 * - else (a map hosted or scaled, the full-screen map between the dials):
 *   centred at the top of the map, kTurnCardTopY below its top edge, both
 *   at the map's scale against the 1088 wide picture (0.5 to 1.5). */
inline void card_rect(bool hud, bool at_size, int mx, int my, unsigned mw, unsigned mh, int cx, int cy, unsigned cw,
                      unsigned ch, int *x, int *y, unsigned *w, unsigned *h)
{
    (void)mh;
    if (at_size && !hud) {
        *x = mx + cx;
        *y = my + cy;
        *w = cw;
        *h = ch;
        return;
    }
    double s;
    if (hud) {
        s = 0.9 * mw / cw;
        s = s > 1.0 ? 1.0 : s;
    } else {
        s = mw / 1088.0;
        s = s < 0.5 ? 0.5 : s > 1.5 ? 1.5 : s;
    }
    *w = (unsigned)(cw * s + 0.5);
    *h = (unsigned)(ch * s + 0.5);
    *x = mx + ((int)mw - (int)*w) / 2;
    *y = my + (hud ? 0 : (int)(kTurnCardTopY * s + 0.5));
}

struct Maneuver {
    enum Kind {
        None,   /* no manoeuvre: no card */
        Straight,
        SlightLeft,
        Left,
        SharpLeft,
        SlightRight,
        Right,
        SharpRight,
        UTurn,        /* back over the left, as where traffic keeps right */
        UTurnRight,   /* back over the right, as where traffic keeps left */
        KeepLeft,     /* a fork's left branch, the right one grey */
        KeepRight,
        ExitLeft,     /* off a motorway to the left, the motorway grey */
        ExitRight,
        Roundabout,   /* the ring, and its exit at exit_deg */
        Arrive,       /* the destination: a flag */
        ArriveLeft,   /* the destination on the left of the road */
        ArriveRight,
        Other,  /* a manoeuvre whose arrow is not known (route_box.h): a plain mark */
    };
    Kind kind = None;
    /* Roundabout: where its exit leads, in degrees clockwise from straight
     * ahead (-90 left, 0 straight on, 90 right, 180 back), driven round
     * anticlockwise as where traffic keeps right */
    int exit_deg = 0;
    std::string distance;   /* as shown: "200 m" */
    std::string road;       /* the road after the manoeuvre, or its description */
    std::string arrival;    /* the arrival time at the destination, "HH:MM"; "" none */
    std::string remaining;  /* the time left to it, "12 min", "1 h 05"; only with arrival */

    bool operator==(const Maneuver &o) const
    {
        return kind == o.kind && exit_deg == o.exit_deg && distance == o.distance && road == o.road &&
               arrival == o.arrival && remaining == o.remaining;
    }
    bool operator!=(const Maneuver &o) const { return !(*this == o); }
};

/* The kind by its name on the control socket ("straight", "slight_left",
 * "left", "sharp_left", "slight_right", "right", "sharp_right", "uturn",
 * "uturn_right", "keep_left", "keep_right", "exit_left", "exit_right",
 * "roundabout", "arrive", "arrive_left", "arrive_right", "other", "none");
 * false for another name. */
bool maneuver_kind(const std::string &name, Maneuver::Kind *out);

/* The card for m as kTurnCardW * kTurnCardH * 4 bytes of RGBA; compact,
 * kTurnCardW * kTurnCardCompactH, all on one line. */
void render_turn_card(const Maneuver &m, std::vector<uint8_t> *rgba, bool compact = false);

}  // namespace woc

#endif
