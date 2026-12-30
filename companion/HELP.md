## Roland VR-6HD

This module controls the Roland VR-6HD over its LAN control connection.

## Configuration

- Enter the switcher's IP address and network password.
- The default TCP port is 8023.
- Basic LAN commands and feedback polling require VR-6HD system version 2.20 or later.
- Set the poll interval to `0` to disable status polling. The default is 1000 ms. Positive values below 250 ms use 250 ms.
- Enable verbose logging to see the commands sent and replies received.

## Actions

### Video and transitions

- Run Macro
- Assign Input
- Assign Output
- Assign AUX source
- Select Program, Preview, or AUX 1 source
- Cut Transition or Auto Transition
- Toggle Freeze or Output Fade
- Set Transition Type, Mix Type, Wipe Type, and Wipe Direction

Input assignment lists the VR-6HD's HDMI inputs, 16 stills, Video Player, and N/A. Output assignment lists HDMI 1–3, USB, Stream/Record, and LCD Monitor, with Program, Sub Program, Preview, AUX 1, Multi-View, and Still-View sources.

### Keys and downstream key

- Set Key 1, Key 2, or DSK 1 On or Off for Program or Preview
- Toggle Key 1, Key 2, or DSK 1 on either bus using its current polled state
- Set the source and key type for Key 1 or Key 2
- Set DSK mode (Self Key, Alpha Key, or External Key), key source, fill source, and key type

### Media, streaming, and scene memory

- Control Video Player and SRT Input
- Set Stream/Record type to RTMP or SRT
- Start or stop Stream/Record or SRT Out
- Toggle Stream/Record according to its current type and status
- Load, save, or initialize a scene memory
- Refresh scene memory names from the switcher

### Audio

- Set audio input mute, solo, and level
- Set audio output mute and level

PTZ camera control is not included in this update; use a separate Companion PTZ module.

## Upgrading existing buttons

Back up your Companion configuration before upgrading. Supported saved Program/Preview sources and Program Key/DSK buttons are migrated automatically. Unsupported legacy choices, including SDI ports, Sub Program layers and removed PTZ controls, become inert **Legacy Action (requires review)** entries. Replace these manually using the original settings shown in each entry. If upgrading an unofficial 1.1.x build, reselect saved Still-View output and N/A input assignments. Keep polling enabled for state-dependent toggles.

## Feedbacks

- Input Tally
- Program Source Selected
- Preview Source Selected
- Key On Air (choose Key/DSK and Program/Preview)
- Stream & Record On Air
- Stream & Record Ready
- Video Player Playing and Video Player Ready
- SRT Input Started and SRT Input Ready
- Audio Meter Above Threshold

## Variables

Variables use the `vr6hd` namespace and appear after the module connection is added. Status variables update from the switcher's polling replies.

- `$(vr6hd:model)`, `$(vr6hd:version)`
- `$(vr6hd:pgm_source)`, `$(vr6hd:pgm_input)`, `$(vr6hd:preview_source)`, `$(vr6hd:preview_input)`
- `$(vr6hd:tally_video1)` through `$(vr6hd:tally_video6)`, `tally_still1` through `tally_still16`, `tally_videoplayer`, and `tally_input1` through `tally_input6`
- `$(vr6hd:key1_tally)`, `$(vr6hd:key2_tally)`, `$(vr6hd:dsk1_tally)` (0 off, 1 Program, 2 Preview, 3 both)
- `$(vr6hd:stream_status)`, `$(vr6hd:stream_type)`, `$(vr6hd:stream_ready)`, `$(vr6hd:stream_time)`
- `$(vr6hd:video_player_status)`, `$(vr6hd:video_player_ready)`, `$(vr6hd:srt_in_status)`, `$(vr6hd:srt_in_ready)`
- `$(vr6hd:loaded_memory_number)`, `$(vr6hd:loaded_memory_name)`, and `$(vr6hd:memory_1_name)` through `$(vr6hd:memory_32_name)`
- Audio meter variables report dB or `-INF`. Examples include `$(vr6hd:audio_meter_xlr1)`, `$(vr6hd:audio_meter_v_player)`, and `$(vr6hd:audio_meter_out_main)`.

Input tally values follow Roland's status protocol: 0 off, 1 Program, 2 Preview, and 3 both.

## Presets

- Source buttons select each available source on Preview and turn green on Preview or red when that source is on Program.
- Cut, Auto, freeze, and output fade controls
- Program/Preview On, Off, and Toggle buttons for Key 1, Key 2, and DSK 1
- DSK mode buttons, AUX 1 source buttons, and macro buttons 1–100
- Video Player, SRT Input, Stream/Record, and SRT Out controls
- Audio meter threshold indicators
