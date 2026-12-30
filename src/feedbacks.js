const { combineRgb } = require('@companion-module/base')

module.exports = {
	initFeedbacks: function () {
		const self = this
		const white = combineRgb(255, 255, 255)
		const red = combineRgb(220, 0, 0)
		const green = combineRgb(0, 160, 0)
		const orange = combineRgb(230, 110, 0)
		const normalizeSource = (source) => {
			const value = String(source || '').trim().toUpperCase().replace(/\s+/g, '')
			const video = /^VIDEO(\d+)$/.exec(value)
			if (video) return `HDMI${video[1]}`
			if (value === 'VIDEOPLAYER' || value === 'VPLAYER') return 'V.PLAYER'
			return value
		}
		const sourceSelected = (bus, source) => {
			const state = self.state || {}
			const current = bus === 'program' ? [state.pgmSource, state.pgmInput] : [state.pstSource, state.pstInput]
			const wanted = normalizeSource(source)
			return Boolean(wanted) && current.some((value) => normalizeSource(value) === wanted)
		}
		const tallySelected = (feedback) => {
			const input = Number(feedback.options.input)
			const status = Number(self.state && self.state.tally && self.state.tally[input])
			if (!Number.isInteger(input) || input < 0 || input >= self.TALLYDATA.length || !Number.isFinite(status)) return false
			// Roland TLY values are bit flags: 1 = PGM, 2 = PST, 3 = both.
			const mask = feedback.options.state === 'program' ? 1 : 2
			return (status & mask) !== 0
		}
		const feedbacks = {
			tally: {
				type: 'boolean', name: 'Input Tally', label: 'Input Tally',
				description: 'Indicates whether a source is on the program or preview bus.',
				options: [
					{ type: 'dropdown', label: 'Source', id: 'input', default: self.TALLYDATA[0].id, choices: self.TALLYDATA },
					{ type: 'dropdown', label: 'Bus', id: 'state', default: 'program', choices: [{ id: 'program', label: 'Program' }, { id: 'preview', label: 'Preview' }] },
				],
				defaultStyle: { color: white, bgcolor: red },
				callback: tallySelected,
			},
			pgm_source: {
				type: 'boolean', name: 'PGM Source Selected', label: 'PGM Source Selected',
				options: [{ type: 'dropdown', label: 'Source', id: 'source', default: self.CHOICES_VIDEO_SOURCES[0].id, choices: self.CHOICES_VIDEO_SOURCES }],
				defaultStyle: { color: white, bgcolor: red },
				callback: (feedback) => sourceSelected('program', feedback.options.source),
			},
			preview_source: {
				type: 'boolean', name: 'Preview Source Selected', label: 'Preview Source Selected',
				description: 'Active when selected on Preview and not on Program, so Program remains the visible live state.',
				options: [{ type: 'dropdown', label: 'Source', id: 'source', default: self.CHOICES_VIDEO_SOURCES[0].id, choices: self.CHOICES_VIDEO_SOURCES }],
				defaultStyle: { color: white, bgcolor: green },
				callback: (feedback) => sourceSelected('preview', feedback.options.source) && !sourceSelected('program', feedback.options.source),
			},
			key_on_air: {
				type: 'boolean', name: 'Key On Air', label: 'Key On Air',
				options: [
					{ type: 'dropdown', label: 'Layer', id: 'layer', default: 'PinP1', choices: [{ id: 'PinP1', label: 'PinP 1' }, { id: 'PinP2', label: 'PinP 2' }, { id: 'DSK1', label: 'DSK 1' }] },
					{ type: 'dropdown', label: 'Bus', id: 'bus', default: 'program', choices: [{ id: 'program', label: 'Program' }, { id: 'preview', label: 'Preview' }] },
				],
				defaultStyle: { color: white, bgcolor: green },
				callback: (feedback) => {
					const state = self.state
					return feedback.options.layer === 'DSK1'
						? (feedback.options.bus === 'program' ? state.dskProgram : state.dskPreview) === true
					: ((feedback.options.bus === 'program' ? state.pinpProgram : state.pinpPreview) || {})[feedback.options.layer] === true
				},
			},
			stream_on_air: {
				type: 'boolean', name: 'Stream & Record On Air', label: 'Stream & Record On Air', options: [],
				defaultStyle: { color: white, bgcolor: red },
				callback: () => self.state.streamStatus === 'ONAIR',
			},
			stream_ready: {
				type: 'boolean', name: 'Stream & Record Ready', label: 'Stream & Record Ready', options: [],
				description: 'Active when the VR-6HD reports that Stream & Record or SRT Out can start.',
				defaultStyle: { color: white, bgcolor: green },
				callback: () => self.state.streamReadyStatus === 'OK',
			},
			video_player_playing: {
				type: 'boolean', name: 'Video Player Playing', label: 'Video Player Playing', options: [],
				defaultStyle: { color: white, bgcolor: green },
				callback: () => self.state.videoPlayerStatus === 'PLAY',
			},
			video_player_ready: {
				type: 'boolean', name: 'Video Player Ready', label: 'Video Player Ready', options: [],
				defaultStyle: { color: white, bgcolor: green },
				callback: () => self.state.videoPlayerReadyStatus === 'OK',
			},
			srt_in_started: {
				type: 'boolean', name: 'SRT Input Started', label: 'SRT Input Started', options: [],
				defaultStyle: { color: white, bgcolor: green },
				callback: () => self.state.srtInStatus === 'STARTED',
			},
			srt_in_ready: {
				type: 'boolean', name: 'SRT Input Ready', label: 'SRT Input Ready', options: [],
				defaultStyle: { color: white, bgcolor: green },
				callback: () => self.state.srtInReadyStatus === 'OK',
			},
			audio_meter_over: {
				type: 'boolean', name: 'Audio Meter Above Threshold', label: 'Audio Meter Above Threshold',
				options: [
					{ type: 'dropdown', label: 'Meter', id: 'meter', default: 0, choices: self.AUDIO_METER_NAMES.map((meter, id) => ({ id, label: meter.label })) },
					{ type: 'number', label: 'Threshold (dB)', id: 'threshold', min: -80, max: 10, default: -20 },
				],
				defaultStyle: { color: white, bgcolor: orange },
				callback: (feedback) => {
					const reading = self.state.audioMeters && self.state.audioMeters[Number(feedback.options.meter)]
					// SPLV reports dB directly. Only the level-setting commands use tenths.
					return reading !== '' && Number.isFinite(Number(reading)) && Number(reading) > Number(feedback.options.threshold)
				},
			},
		}
		this.setFeedbackDefinitions(feedbacks)
	},
}
