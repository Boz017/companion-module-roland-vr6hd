# Companion module for Roland VR-6HD

Control a Roland VR-6HD from [Bitfocus Companion](https://bitfocus.io/companion) over the switcher's LAN control connection.

Originally based on Bitfocus’s [VR-120HD Companion module](https://github.com/bitfocus/companion-module-roland-vr120hd).

## Installation

Search for “Roland VR-6HD” in Companion’s Module Manager. For development, install the packaged module through Companion’s module management screen. Configure the switcher's IP address and network password. The module uses TCP port 8023.

Basic LAN commands and status polling require VR-6HD system version 2.20 or later. Set the feedback poll interval to `0` to disable polling. Polling uses the switcher's status commands at the selected interval.

## Included controls

- Program, Preview, and AUX 1 source selection
- Input and output assignment
- Cut, Auto Transition, freeze, and output fade
- Program and Preview control for Key 1, Key 2, and DSK 1, including state-aware toggles
- PnP/Key source and type; DSK mode, key source, fill source, and key type
- Stream/Record and SRT Out start/stop, with a mode-aware Stream/Record toggle
- Video Player and SRT Input control
- Scene memory load, save, initialize, and name refresh
- Audio input mute, solo, and level; audio output mute and level
- Audio meter threshold feedbacks
- Macro execution (1–100)

The module leaves PTZ camera control to a separate Companion PTZ module. The legacy integrated camera actions are not included in this update.

## Feedback, variables, and presets

Feedbacks track source selection, input tally, Key/DSK state on Program and Preview, Stream/Record state, media readiness/status, and audio levels. The module polls the VR-6HD for current state and refreshes the variables after each reply.

Variables use the `vr6hd` namespace. Examples include `$(vr6hd:pgm_source)`, `$(vr6hd:preview_source)`, `$(vr6hd:tally_video1)`, `$(vr6hd:key1_tally)`, `$(vr6hd:dsk1_tally)`, `$(vr6hd:stream_status)`, and `$(vr6hd:memory_1_name)`. Tally values are `0` off, `1` Program, `2` Preview, and `3` both.

Preset buttons cover each available video source on Preview; their background turns green on Preview and red when that source is on Program. Other presets include transitions, AUX 1, Key/DSK bus controls, DSK modes, media/stream commands, macros, and audio meter indicators.

## Upgrading from the original module

Back up your Companion configuration before upgrading. Existing supported action IDs are retained; numeric Program/Preview source choices are migrated to their named VR-6HD equivalents, and existing supported Key/DSK controls default to Program. Choices that referred to unsupported ports, Sub Program layers, or unavailable functions are migrated to an inert **Legacy Action (requires review)**; replace those actions manually. The former integrated PTZ actions are not migrated.

If upgrading from the unofficial 1.1.x development packages, reselect any saved Still-View output or N/A input assignments. These two choices used IDs that conflicted with the original community module.

## Development

Run `npm ci` followed by `npm test` for the offline regression tests. Use Node 18 and Yarn Classic for the original Companion toolchain. Run `npx companion-module-build` to build a distributable package; include the original MIT license in any redistributed package. The automated tests mock device I/O; verify against actual VR-6HD hardware before using the module in production.

Suggested hardware checks (off-air, using a backed-up configuration):
- Connect with the network password; disconnect/reconnect and verify the status updates.
- Recall a Preview source, Cut/Auto, and confirm matching Program/Preview tally.
- Check Key 1, Key 2 and DSK 1 on each bus, including their toggle feedback.
- Test audio mute/level, media playback and scene memory recall/name refresh.
- Verify RTMP and SRT start/stop and toggle behavior with a test destination.
- Import original module buttons and check that unsupported choices are reported without issuing commands.

## License

[MIT License](LICENSE)

## Author

- jacopen (original VR-6HD module)
