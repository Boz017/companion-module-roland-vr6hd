const { combineRgb } = require('@companion-module/base')

module.exports = {
	initPresets: function () {
		const presets = {}
		const white = combineRgb(255, 255, 255)
		const dark = combineRgb(38, 42, 48)
		const blue = combineRgb(0, 92, 170)
		const purple = combineRgb(95, 55, 145)
		const orange = combineRgb(230, 110, 0)
		const red = combineRgb(220, 0, 0)
		const green = combineRgb(0, 160, 0)

		const makeButton = (text, bgcolor, feedbacks, actionId, actionOptions, category, name) => ({
			type: 'button',
			category,
			name,
			style: {
				text,
				size: '18',
				color: white,
				bgcolor,
				alignment: 'center:center',
			},
			feedbacks,
			steps: [{ down: actionId ? [{ actionId, options: actionOptions }] : [], up: [] }],
		})

		// Each source preset recalls that source to Preview. The Program feedback
		// is included so the same button turns red when that source goes live.
		for (const source of this.CHOICES_VIDEO_SOURCES) {
			const safeId = String(source.id).toLowerCase().replace(/[^a-z0-9]+/g, '_')
			presets[`preview_${safeId}`] = makeButton(
				source.label,
				dark,
				[
					{ feedbackId: 'pgm_source', options: { source: source.id }, style: { bgcolor: red } },
					{ feedbackId: 'preview_source', options: { source: source.id }, style: { bgcolor: green } },
				],
				'select_pvw', { input: source.id }, 'Program / Preview', `${source.label} (Preview)`,
			)
		}

		// Transition and output controls.
		presets.cut = makeButton('CUT', blue, [], 'cut', {}, 'Transition', 'Cut')
		presets.auto = makeButton('AUTO', orange, [], 'auto_transition', {}, 'Transition', 'Auto Transition')
		presets.freeze = makeButton('FREEZE', dark, [], 'toggle_freeze', {}, 'Transition', 'Toggle Freeze')
		presets.fade_to_black = makeButton('FADE\nTO BLACK', dark, [], 'toggle_output_fade', {}, 'Transition', 'Toggle Output Fade')

		// AUX 1 source recall, including the switcher's Program Link option.
		for (const source of [...this.CHOICES_VIDEO_SOURCES, { id: 'PGMLINK', label: 'PGM Link' }]) {
			const safeId = String(source.id).toLowerCase().replace(/[^a-z0-9]+/g, '_')
			presets[`aux_${safeId}`] = makeButton(
				`${source.label}\nAUX`, dark, [], 'select_aux', { source: source.id }, 'AUX 1', `${source.label} to AUX 1`,
			)
		}

		// The VR-6HD exposes two keys and one DSK on both Program and Preview.
		// Presets issue explicit On/Off commands and show each bus's tally color.
		const keyPresets = [
			{ name: 'Key 1', input: 18, layer: 'PinP1' },
			{ name: 'Key 2', input: 19, layer: 'PinP2' },
			{ name: 'DSK 1', input: 22, layer: 'DSK1' },
		]
		const keyBuses = [
			{ id: 'program', label: 'Program', color: red },
			{ id: 'preview', label: 'Preview', color: green },
		]
		for (const key of keyPresets) {
			for (const bus of keyBuses) {
				const id = `${key.name}_${bus.id}`.toLowerCase().replace(/[^a-z0-9]+/g, '_')
				presets[`${id}_on`] = makeButton(
					`${key.name}\n${bus.label}\nON`, dark,
					[{ feedbackId: 'key_on_air', options: { layer: key.layer, bus: bus.id }, style: { bgcolor: bus.color } }],
					'pnpkey_enable', { pinp: key.input, bus: bus.id, enable: 1 }, 'Key / DSK', `${key.name} ${bus.label} On`,
				)
				presets[`${id}_off`] = makeButton(
					`${key.name}\n${bus.label}\nOFF`, dark, [],
					'pnpkey_enable', { pinp: key.input, bus: bus.id, enable: 0 }, 'Key / DSK', `${key.name} ${bus.label} Off`,
				)
				presets[`${id}_toggle`] = makeButton(
					`${key.name}\n${bus.label}\nTOGGLE`, dark,
					[{ feedbackId: 'key_on_air', options: { layer: key.layer, bus: bus.id }, style: { bgcolor: bus.color } }],
					'pnpkey_toggle', { layer: key.layer, bus: bus.id }, 'Key / DSK', `${key.name} ${bus.label} Toggle`,
				)
			}
		}

		for (const mode of this.CHOICES_DSK_MODES) {
			const safeId = String(mode.label).toLowerCase().replace(/[^a-z0-9]+/g, '_')
			presets[`dsk_mode_${safeId}`] = makeButton(
				`DSK MODE\n${mode.label.toUpperCase()}`, purple, [],
				'set_dsk_mode', { mode: mode.id }, 'Key / DSK', `Set DSK Mode: ${mode.label}`,
			)
		}

		// The VR-6HD supports up to 100 user macros.
		for (let macro = 1; macro <= 100; macro++) {
			presets[`macro_${macro}`] = makeButton(
				`MACRO\n${macro}`, purple, [], 'run_macro', { macro }, 'Macros', `Run Macro ${macro}`,
			)
		}

		// Media playback and streaming controls.
		const videoCommands = [
			{ command: 'PLAY', label: 'PLAY', feedback: [{ feedbackId: 'video_player_playing', options: {}, style: { bgcolor: green } }] },
			{ command: 'PAUSE', label: 'PAUSE', feedback: [] },
			{ command: 'RESUME', label: 'RESUME', feedback: [] },
			{ command: 'STOP', label: 'STOP', feedback: [] },
		]
		for (const item of videoCommands) {
			presets[`video_player_${item.command.toLowerCase()}`] = makeButton(
				`VIDEO\n${item.label}`, dark, item.feedback, 'video_player_control', { command: item.command }, 'Media Player', `Video Player ${item.label}`,
			)
		}

		for (const item of [
			{ command: 'START', label: 'START', feedback: [{ feedbackId: 'srt_in_started', options: {}, style: { bgcolor: green } }] },
			{ command: 'STOP', label: 'STOP', feedback: [] },
		]) {
			presets[`srt_input_${item.command.toLowerCase()}`] = makeButton(
				`SRT IN\n${item.label}`, dark, item.feedback, 'srt_input_control', { command: item.command }, 'Streaming & Recording', `SRT Input ${item.label}`,
			)
		}

		for (const item of [
			{ command: 'START', label: 'START', feedback: [{ feedbackId: 'stream_on_air', options: {}, style: { bgcolor: red } }] },
			{ command: 'STOP', label: 'STOP', feedback: [] },
		]) {
			presets[`stream_record_${item.command.toLowerCase()}`] = makeButton(
				`STREAM / REC\n${item.label}`, dark, item.feedback, 'stream_record_control', { command: item.command }, 'Streaming & Recording', `Stream & Record ${item.label}`,
			)
		}
		presets.stream_record_toggle = makeButton(
			'STREAM / REC\nTOGGLE', dark,
			[{ feedbackId: 'stream_on_air', options: {}, style: { bgcolor: red } }],
			'stream_record_toggle', {}, 'Streaming & Recording', 'Toggle Stream & Record',
		)

		for (const item of [
			{ command: 'START', label: 'START' },
			{ command: 'STOP', label: 'STOP' },
		]) {
			presets[`srt_output_${item.command.toLowerCase()}`] = makeButton(
				`SRT OUT\n${item.label}`, dark, [], 'srt_output_control', { command: item.command }, 'Streaming & Recording', `SRT Output ${item.label}`,
			)
		}

		// Threshold indicators for the built-in audio meters.
		for (const [meterIndex, meter] of this.AUDIO_METER_NAMES.entries()) {
			const safeId = String(meter.id).toLowerCase().replace(/[^a-z0-9]+/g, '_')
			presets[`audio_meter_${safeId}`] = makeButton(
				`${meter.label}\n>-20 dB`, dark,
				[{ feedbackId: 'audio_meter_over', options: { meter: meterIndex, threshold: -20 }, style: { bgcolor: orange } }],
				null, {}, 'Audio Meter Alerts', `${meter.label} Above -20 dB`,
			)
		}

		this.setPresetDefinitions(presets)
	},
}
