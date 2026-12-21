# Changelog

## Unreleased

## 0.11.13

- **Overlays only with the full-screen map:** Cluster overlays shows only
  in Full screen between dials, and the overlays draw only there. In the
  standard map nothing of Cockpit+ runs.
- **Overlays redraw in about half the time,** pixel for pixel the same:
  their text drawing and the side panels' backdrop were nearly all of the
  work, and are done without the waste now. Less load on the head unit,
  a snappier app.

## 0.11.12

- **Show on: Off** turns everything off on the cluster: the overlays and
  the full-screen map too, not only the map. On again brings them back as
  they were.
- **Trip column:** distance, electric distance, average speed and time are
  this drive's (the trip computer's since-start counter), labelled THIS
  DRIVE, whatever counter the car itself shows.

## 0.11.11

- **Quicker efficiency meter:** its bar and number follow the car within
  about half a second (the number changed only every 0.6 s before).
- **Trip column:** it names which of the car's trip computer counters it
  shows (SINCE START, SINCE CHARGE, INDIVIDUAL...) instead of always TRIP.

## 0.11.10

- The Cluster overlays rows showed under the main page's CarPlay and
  Android Auto headings; those headings now hide with the main page's
  other rows and come back with them.

## 0.11.9

- **Cluster overlays settings work:** the car never loaded the five new
  pages they were on (every update to them was refused), while new rows on
  the app's first pages work. The overlay settings now live on the main
  page: Cluster overlays swaps the main page's rows for the overlay rows,
  each overlay section has a Back row at the top, and leaving the app
  returns to the main rows.

## 0.11.8

- **Speed on the full-screen map:** the map covers the cluster's own
  digital speed. With the overlays off, Cockpit+'s speed readout now
  still shows over the full-screen map (its Auto setting), and nowhere
  else.

## 0.11.7

- **Full screen:** the cluster renderer moves the map onto the panel only
  where the app has something drawn over the map's area (on the car: "no
  layer of the client is drawn over its rect"). 0.11.6's clear layer sat
  in the panel's corner, outside it; it now sits inside it.
- **Cluster overlays pages:** checked one by one on the car, every row was
  taken but the page titles were refused, and with them each whole batch
  of updates. The titles named text the head unit doesn't have
  (SID_WOC_*); they are plain text now, like the rows.

## 0.11.6

- **Full screen with the overlays off:** the car's logs showed CarPlay
  drawing the full-screen map, but the cluster's panel never came on
  screen ("panel is not on screen"), so the map was never moved onto it.
  The renderer shows the panel only for something drawn there, and with
  every overlay off there was nothing. The engine now keeps a clear
  2-pixel layer on the panel while the map is full screen.
- The Cluster overlays pages: the first time each opens, the app checks
  its rows one at a time and logs any the head unit refuses, by name, for
  the log QR codes.

## 0.11.5

- **Full screen came back as the small map** when the cluster mode was
  switched away and back within a few seconds: the tool was still busy
  with the first switch, refused the second, and the app never asked
  again. It now asks again every few seconds until the switch is taken.
- **Cluster overlays pages blank:** the car's logs showed the head unit
  had no data for their rows (INVALID_MODELID). Their rows were numbered
  from 520; they are numbered below 256 now, like the app's other pages
  and Cockpit+'s.

## 0.11.4

- **About half as many log QR codes:** each code holds the log's bytes as
  they are (0.11.3 spelled them out as text, a third more), and less of the
  last run and the tool's logs goes in. Still three a press.

## 0.11.3

- The Cluster overlays pages opened blank. Each now has the preview panel
  beside its list, as the app's other pages do (the page layout BMW uses
  for them expects one), with the cluster picture and a description.
- The log QR codes keep the head unit's warnings and errors (0.11.2 left
  some out with its routine messages), the start of the app's run, and
  what the overlays engine is doing with the full-screen map.

## 0.11.2

- **Three log QR codes per press**, side by side, so there are fewer
  photos to take. The SDK's routine messages are left out of the codes,
  so the app's and the overlays engine's own lines fit, and the HUD turns
  service's log (wazeturns.log) is included.
- The app was stopped about a minute after the car started, taking the
  overlays engine and its full-screen map with it until it started again
  (full screen, then the small map, then full screen again). While the
  engine runs, the app stays active with its page closed.
- An error that crashes the app is written to its log, so it shows in the
  QR codes.
- The app's page version is stamped as the app's own (it said 0.10.1), so
  the head unit picks up changed pages.

## 0.11.1

- **Logs as QR codes** on the Logs page (iDrive 7): the app's own log,
  including the last run before a crash, as QR codes on the screen, one per
  press, to photograph without connecting a phone.
- The Cluster overlays pages could show up blank; their components are
  numbered like the app's other pages now.
- The app is lighter: an overlay page is only written to the screen while
  it shows.
- If the app dies twice within 15 minutes with the overlays' engine
  running, the engine stays off (the overlays page says so) until a cluster
  setting changes, instead of crashing in a loop.

## 0.11.0

Cockpit+ in Maps on cluster (iDrive 7), from Hyperionism's Cockpit+:

- **Cluster mode:** the standard map, full screen between the dials or a
  centre map between them. Full screen and centre have CarPlay draw a
  larger map from the next start.
- **Cluster overlays:** Cockpit+'s speed, gear, trip, media, tyres and
  alerts, turn card and arrival time, with all of its settings on their
  own pages. Off by default; the HUD stays Waze turns.
- The overlays sleep with the car (no cluster connection, no car reads
  while parked or in standby).
- The app now starts with the car, which the overlays need, and may use
  up to 192 MB.

Needs the Maps on cluster tool 0.19.0 and Cluster renderer 0.11.0.

## 0.10.2

Waze turns on the HUD: a switch under Head-up display shows Waze's next
turn as BMW's own HUD arrow, read from Waze's turn card on the centre
screen (from JustAnotherPU's Waze HUD). Off by default. Needs the Maps on
cluster tool 0.18.4.

## 0.10.1

On iDrive 8, choose Cluster or Cluster and HUD for CarPlay. Size and
position apply to the experimental HUD map. BMW controls the cluster.

## 0.10.0

Highlight a setting to see an illustration and a short explanation beside it.
**Show on**, **Turn card** and **Cluster map colours** open in place so you
can preview each choice before applying it.

## 0.9.1

On supported CarPlay setups, choose **Turn card → From map app (CarPlay)**
to give your iPhone more room and let the map app show its own directions.

## 0.9.0

While a map layout an app installed waits for your phone to connect again,
the General section shows **Map layouts: Applies at next phone connection**.

## 0.8.0

**Turn card** is a drop-down of **Off**, **Below the arrow** and **At the
top**.

Android Auto's **Zoom** is a slider: to the left shows more map, to the
right bigger text.

CarPlay has **Cluster map colours**, a drop-down: **Dark** (the default)
keeps the cluster map dark, as BMW has it, **Light** keeps it light, and
**Auto** follows the car's day and night. Needs the waze-on-cluster released with it; with an older one the
row is greyed.

CarPlay has **Same Apple Maps view on both screens**, taken at the iPhone's
next connection. If CarPlay keeps disconnecting with it, it turns itself off
and the row under it says so.

## 0.7.2

While BMW's navigation guides a route of its own, the cluster and HUD maps
are hidden and the status says **Hidden while BMW navigation guides**; they
come back once the route ends. Needs the waze-on-cluster released with it.

## 0.7.1

While the turn card is on and the navigation guides with the map on the
cluster, the cluster's central display area set to Off or Assisted Driving
View leaves the card without manoeuvres; a line under **Show an example**
then says what to set instead. Needs the waze-on-cluster released with
it to show; with an older one there is no line.

## 0.7.0

**Turn card** (At the top, the default, Below the arrow or Off) draws the
next manoeuvre, the arrival time and the time left over the cluster map,
over Android Auto's only once you choose a place; **Show an example** shows
one for 10 seconds. With CarPlay, Apple Maps, Google Maps, Waze and Yandex
Maps put the car's arrow in the middle of the cluster map.
Requires the waze-on-cluster released with it.

## 0.6.21

Starts sooner and uses less memory once the Store's deploy tool builds it with a fast start: half the code to load, and its first steps run side by side.

## 0.6.20

The app opens faster and uses less background CPU and memory by preparing the Logs QR code only when Logs is opened and backing off driver-profile checks when no user is signed in.

## 0.6.19

The app uses less background CPU and memory, loads translations only for the active language, and generates the Logs QR code faster.

## 0.6.18

The Status rows say Not supported only where the patch cannot be applied,
and why: `Not supported on this head unit`, `Not supported — no cluster
display`, `Not supported — this cluster`, or `Not supported — this
CarPlay version` (`this Android Auto version`). A patch turned off with
Remove patch reads `Removed`, a cluster that shows the map by itself
`Built in`, and a failure `Failed — press Patch to try again` where Patch
can retry it. Neither section offers Patch where it is not supported or
built in.

## 0.6.17

With Own settings for this driver in use, the page loads the current
driver's settings each time it opens and follows a driver change at once,
and a Show on or HUD change is saved only for the driver in use, so it no
longer ends up in another driver's settings and comes back a few seconds
later. If the driver profile can't be read, these settings stay greyed and
the page says `Driver profile can't be read`. Requires the next
waze-on-cluster.

## 0.6.16

Android Auto: Patch, Remove patch, Zoom and Hide phone's turn card can be
changed again while a change waits for the head-unit restart; one restart
applies the last choice. The cluster map row stays on while Android Auto
still runs its patch until that restart.

## 0.6.15

When boot recovery removes the Android Auto patch because Android Auto
crashed with it, Android Auto's Status reads `Removed — Android Auto crashed`.

## 0.6.14

A Patch or Remove patch that fails shows the reason.

## 0.6.13

`Untested version` is gone from CarPlay's and Android Auto's Status: Maps
on cluster patches every software version of the car it can check, and
removes the patch by itself if the head unit then fails to start. Requires
the next waze-on-cluster.

## 0.6.12

The cluster's safe area is back to 504x368 at (286, 72); a smaller area made
Apple Maps show a black or card-only cluster.

## 0.6.11

Apple Maps and Google Maps keep their arrival time, road names and turn
card inside the part of the cluster map you can see, from the next
head-unit start.

## 0.6.10

Waze on cluster is renamed Maps on cluster, with its name translated in
every language, since it shows the map of Waze, Google Maps or Apple Maps.
Your settings stay as they are.

## 0.6.9

CarPlay's Status shows `Update needed` while the CarPlay patch on the car
lacks the arrival time on the cluster map; its Patch button adds it. With
the patch, Apple Maps and Google Maps show your arrival time on the cluster
during a route.

## 0.6.8

A plainer description in the Store: on supported cars the map turns on by
itself after you install the app and restart the head unit.

## 0.6.7

Keep HUD map over BMW's pop-ups, a checkbox in HUD. Unticked, the default,
the HUD map steps aside while BMW's HUD media and list pop-ups show, such
as the media source list, and comes back after they go; it
never steps aside for route guidance. Ticked, it stays shown over them.
Kept for the next start, and per driver profile with Own settings for this
driver.

## 0.6.6

Show on gets **Off**: the map leaves the cluster
and the HUD at once and BMW's own content comes back, with no CarPlay or
Android Auto reconnect and no restart, for a phone that keeps sending its
map after the route ends. Cluster, HUD or both again shows the map with
the phone's next frame. Kept for the next start, and per driver profile
with Own settings for this driver. While Off, the HUD's size and position
and Hide BMW's turn box are greyed.

## 0.6.5

The Store shows the app's icon while it is not installed.

## 0.6.4

Map settings per driver profile, after eroobeeroo's #41. Show on, the HUD
map's size and its position stay shared by every driver profile; Own
settings for this driver, a checkbox under Show on, gives the profile in
use its own copy, which the head unit switches to with the profile.
Unticked, the profile uses the shared settings again. Greyed while no
driver profile is detected.

## 0.6.3

The same app, built by the release that sets its version. Nothing changes
on the car.

## 0.6.2

The app's tile keeps its name in the Apps menu after the app manager stops
the app: the tile shows the name and icon the app manager gives it.

## 0.6.1

Android Auto's Patch is offered on an `Untested version` too, and patches
it; an install leaves such a version as it is. While Android Auto reports
any other conflict, Zoom out, Zoom in and Hide phone's turn card are greyed
and its Status names the conflict (`Changed by another tool`, `Not
supported on this car`, `Unavailable`), also while it is patched.

Remove patch, for CarPlay and Android Auto, is offered whenever something
of the patch is on disk, also while it waits for a restart (`Patched after
restart`). A patch waiting over the original is removed at once and the
Status reads `Not patched`; one waiting over a running patch leaves a
removal that waits too (`Removed after restart`). Requires
waze-on-cluster 0.9.1, which finds Android Auto's edit sites in any aapd
build, undoes the proven builds without their backups, and refuses a
removal of the tool while an edit of its own is left.

## 0.6.0

The map on the HUD, contributed by eroobeeroo and wesleyredhat. Show on, a
drop-down in General, chooses where the map shows: Cluster (the default),
HUD (experimental) or Cluster and HUD (experimental); with both the HUD uses
up to half the upload bandwidth, only what it needs. With the map not on
the cluster, `Cluster map: Off` and the Hide BMW's turn box checkbox is
greyed. A HUD section: `HUD map: …`, the Size slider (5 %
a step from 30 % to 85 %) and `Position: …` with Move left, Move right, Move
up, Move down and Centre, greyed while the HUD is off, and while the
cluster renderer keeps it off after errors (`HUD map: Disabled after
errors`). The settings take effect at once and are kept for the next
start, in a file of their own that waze-on-cluster 0.8 does not read, so
going back to it keeps working. These rows are in the head unit's display language, as is the rest
of the page. Requires waze-on-cluster 0.9.0.

The page's sections: General first, then HUD, CarPlay, Android Auto.
Restart head unit and its Restart row are the page's last rows, so nothing
above them moves when they show.

CarPlay's section shows `CarPlay Wi-Fi: 5 GHz` or `CarPlay Wi-Fi: 2.4 GHz`
while CarPlay runs over Wi-Fi and waze-on-cluster knows the band. On 2.4
GHz a line under it says `Audio may cut out. On your iPhone, turn Wi-Fi off
and on.` Saved logs include CarPlay's Wi-Fi band, the Wi-Fi interfaces'
counters and the kernel's Wi-Fi connection lines.

## 0.5.7

The map's capture starts at boot after the head unit's media bus is up,
ordered after BMW's own media services and never holding any of them up.
Requires waze-on-cluster 0.8.6.

## 0.5.6

When boot recovery removed a patch because the head unit kept restarting
with it, its Status row reads `Removed — head unit kept restarting`, in the
display language, also with part of the patch left, until its Patch button
applies the patch again. On a head unit that refuses the tool, `Not
supported on this car` comes first. Requires waze-on-cluster 0.8.5.

## 0.5.5

On a HIGH F car where waze-on-cluster 0.8.2 removed the patch at boot, the
update puts it back by itself: the app shows `Status: Patched after
restart`, and the map returns at the next head-unit start or drive.
Requires waze-on-cluster 0.8.4.

## 0.5.4

HIGH F head units are supported again, as every variant is; only a head
unit whose variant cannot be read shows `Not supported on this car`.
Requires waze-on-cluster 0.8.3.

## 0.5.3

Every word on both pages, and the tile's name, in the head unit's display
language: each language the iDrive 7 HMI offers, English where a language
has no translation. A change of the display language shows at once. Values
from the tools (reasons, addresses, numbers) are shown as they are.

## 0.5.2

On a head unit that refuses the tool (HIGH F, or a variant it cannot
read), CarPlay and Android Auto both read `Status: Not supported on this
car`, also while a patch from before is on disk or an apply of it waits
for the next start, which boot recovery turns into a restore; Restart head
unit stays offered while one is needed. Neither Patch button, Zoom out,
Zoom in nor the turn card checkbox is offered there; Remove patch stays.
`Cluster map: Unavailable` while the tool reports itself unsupported, and
the Hide BMW's turn box row is greyed. Requires waze-on-cluster 0.8.2.

## 0.5.1

The main page in three sections under header rows. CarPlay and Android Auto
have the same rows with the same words: `Status: …`, Patch and Remove
patch; Android Auto adds Zoom (`Zoom: 170 dpi`), Zoom out, Zoom in and the
Hide phone's turn card checkbox. General: `Cluster map: …` (the map the
shared render draws for either phone), the Hide BMW's turn box checkbox,
Logs, and Restart head unit with its `Restart: …` row. Info rows read
`Name: Value`; on/off settings are `Hide …` checkboxes; `(after restart)`
marks a value that waits for the next head-unit start. Both Status rows
use one set of words (`Patched`, `Not patched`, `Patching…`, `Patched after
restart`, `Failed`, `Not supported on this car`, …). Rows stay in place and
are greyed when they cannot act; while any change runs, every change in
both sections is greyed. Restart head unit, the last row, shows only while
a change waits for a restart; its row says when it failed, why, and when
the 10-minute limit allows the next. The log lines and the setup line are
off the main page; Start capture is on the Logs page. Restart head unit
asks the Node State Manager for a normal restart. Requires
waze-on-cluster 0.8.1.

## 0.5.0

Android Auto next to CarPlay: a line with its state (patched and its
density, off, pending, not supported on this car, untested aapd build),
Enable Android Auto, Disable Android Auto, Zoom out and Zoom in for the
density, and Hide turn card / Show turn card. Restart head unit also
activates a pending Android Auto change. Requires waze-on-cluster 0.8.0.

## 0.4.4

Hide BMW turn box: a checkbox on the main page. Ticked (the default), BMW's
own CarPlay turn-by-turn box on the cluster stays hidden while the Waze map
shows; unticked, it shows. The choice takes effect at once and is kept
across restarts and updates. While the cluster renderer keeps the box shown
(its mapping guard), the checkbox is greyed and labelled unavailable.
Requires waze-on-cluster 0.7.13.

## 0.4.3

A Logs page: Save logs saves an archive of the tools' logs, the journal
lines they keep and their status, and a phone on the car's Wi-Fi hotspot
downloads the saved archives from the address the page shows, as text and as
a QR code. Requires waze-on-cluster 0.7.11.

## 0.4.1

While CarPlay's stream is live but shows no map, the status says why, from
waze-on-cluster 0.7.2 on: "Stream lost — reconnect CarPlay", or "Stream
lost — restarting CarPlay" where the tool restarts CarPlay itself.

## 0.4.0

The page says to set Instrument cluster > Central display area to Map view:
the Waze map replaces the stock map while CarPlay streams it, and the stock
map is back when the stream ends or freezes. A frozen stream shows "Map
frozen — reconnect CarPlay". Requires waze-on-cluster 0.6.0.

## 0.3.1

The page says to set Instrument cluster > Central display area to Off: with
Map view, Route preview or Assisted Driving View there, the cluster shows its
own content in the centre instead of the map.

## 0.3.0

Installing the app from the Store installs the Waze tool and the cluster
renderer too. The tool writes the CarPlay patch as it installs, without
restarting CarPlay; until the next head-unit start the app shows "Patch
pending — reboot to activate". Enable map appears only when the patch is
off, unknown or out of date, Disable map only when it is on. When the install
leaves CarPlay unpatched (an unknown CarPlay build, or another tool starting
CarPlay), the app says why and offers Enable map. The Store can remove the
app and then the Waze tool, which restores CarPlay.

## 0.2.11

When a patch change waits for the next head-unit start, the app says so and
offers a Restart head unit button. A boot recovery service restores the
original CarPlay binary after repeated failed starts with the patch.

## 0.2.10

The map appears on the cluster by itself when CarPlay streams it and goes
away when the stream stops; there is no Show or Stop button. Disable map
turns the feature off.

## 0.2.9

Enable map sets the area where the phone places its guidance, so Waze's
next-turn banner stays visible between the gauges. Units patched with a
full-frame area are prompted to update.

## 0.2.8

The map is drawn in the cluster's native map area (1088x480), under the
gauges. Units patched at another size are prompted to Enable map again.

## 0.2.7

Enable map applies a single patch configuration, including the size the
phone renders the map at. Units on another panel setting are prompted to
update.

## 0.2.6

Enable map uses a single capture path; the capture mode row is removed.
Capture logs has its own button.

## 0.2.5

The status line reads "Patch state unknown — enable the map" until the patch
daemon reports, so the page opens cleanly.

## 0.2.4

After Enable map, the cluster stream starts with the CarPlay session. A patch
waiting for the next head-unit start reads "Patch pending — …".

## 0.2.3

The diagnostic capture window is up to 5 minutes.

## 0.2.2

Capture mode offers a UDP stream sink.

## 0.2.1

Capture logs: a bounded DLT capture, with its status and an early stop.

## 0.2.0

A capture mode choice for Enable map.

## 0.1.0

First release: a page to apply and revert the CarPlay patch, show and stop
the map on the cluster, and read both tools' logs.
