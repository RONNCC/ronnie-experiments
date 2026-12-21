# MAVLink, from wire to screen

A single-page, light technical field guide to the MAVLink vehicle protocol for
software engineers new to aviation.

- **§1** What MAVLink is (and is not), with a conceptual diagram of ground
  control station, flight controller, companion computer, and camera/gimbal.
- **§2** A simulated heartbeat + telemetry link (synthetic environmental-survey
  quadrotor): play/pause/step/reset, a drop-heartbeat toggle, sample freshness,
  and "last heard" vs "healthy" with a clearly labeled illustrative timeout.
- **§3** A clickable/keyboard byte-level MAVLink 1 vs MAVLink 2 frame inspector:
  start marker, length, sequence, source IDs vs message ID, payload, CRC, and
  the optional v2 signature.
- **§4** Broadcast streams vs addressed workflows with feedback (command/ack,
  parameter protocol, mission transfer), plus a side note on dialects.
- **§5** General engineering tradeoffs, a skim card, and verified source links.

All demo data is synthetic and generated in the browser; the page makes no
network connections and contains no command construction, mission recipes, or
configuration steps. Plain local HTML/CSS/JS — no external fonts, no build
step, no runtime services. Keyboard and mobile friendly; respects
`prefers-reduced-motion`.

Primary sources: [mavlink.io](https://mavlink.io/en/about/overview.html)
(overview, serialization, MAVLink 2, heartbeat, microservices, common message
set), [PX4 docs](https://docs.px4.io/v1.17/en/mavlink/), and
[ArduPilot dev docs](https://ardupilot.org/dev/docs/mavlink-basics.html).
