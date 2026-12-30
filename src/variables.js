module.exports = {
	initVariables: function () {
		const variables = [
			['model', 'Switcher Model'],
			['version', 'Firmware Version'],
			['pgm_source', 'PGM Source'],
			['pgm_input', 'PGM Input Channel'],
			['preview_source', 'Preview Source'],
			['preview_input', 'Preview Input Channel'],
			['stream_status', 'Stream & Record Status'],
			['stream_type', 'Stream & Record Type'],
			['stream_ready', 'Stream & Record Readiness'],
			['stream_time', 'Stream & Record Elapsed Seconds'],
			['key1_tally', 'Key 1 Tally (0 Off, 1 PGM, 2 Preview, 3 Both)'],
			['key2_tally', 'Key 2 Tally (0 Off, 1 PGM, 2 Preview, 3 Both)'],
			['dsk1_tally', 'DSK 1 Tally (0 Off, 1 PGM, 2 Preview, 3 Both)'],
			['video_player_status', 'Video Player Status'],
			['video_player_ready', 'Video Player Readiness'],
			['srt_in_status', 'SRT Input Status'],
			['srt_in_ready', 'SRT Input Readiness'],
			['loaded_memory_number', 'Loaded Scene Memory Number'],
			['loaded_memory_name', 'Loaded Scene Memory Name'],
		].map(([variableId, name]) => ({ variableId, name }))
		this.CHOICES_MEMORY.forEach((memory) => variables.push({ variableId: `memory_${memory.id + 1}_name`, name: `Scene Memory ${memory.id + 1} Name` }))
		this.TALLYDATA.forEach((input) => variables.push({ variableId: `tally_${input.shortlabel}`, name: `${input.label} Tally (0 Off, 1 PGM, 2 Preview, 3 Both)` }))
		this.AUDIO_METER_NAMES.forEach((meter) => variables.push({ variableId: `audio_meter_${meter.id.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`, name: `${meter.label} Audio Meter (dB x10, -INF as text)` }))
		this.setVariableDefinitions(variables)
		this.checkVariables()
	},

	checkVariables: function () {
		const state = this.state || {}
		const values = {
			model: this.MODEL || '',
			version: this.VERSION || '',
			pgm_source: this.sourceLabel(state.pgmSource),
			pgm_input: state.pgmInput || '',
			preview_source: this.sourceLabel(state.pstSource),
			preview_input: state.pstInput || '',
			stream_status: state.streamStatus || '',
			stream_type: state.streamType || '',
			stream_ready: state.streamReadyStatus || '',
			stream_time: state.streamTime || '',
			key1_tally: this.layerTallyValue(state.pinpProgram && state.pinpProgram.PinP1, state.pinpPreview && state.pinpPreview.PinP1),
			key2_tally: this.layerTallyValue(state.pinpProgram && state.pinpProgram.PinP2, state.pinpPreview && state.pinpPreview.PinP2),
			dsk1_tally: this.layerTallyValue(state.dskProgram, state.dskPreview),
			video_player_status: state.videoPlayerStatus || '',
			video_player_ready: state.videoPlayerReadyStatus || '',
			srt_in_status: state.srtInStatus || '',
			srt_in_ready: state.srtInReadyStatus || '',
			loaded_memory_number: state.loadedMemory === undefined ? '' : state.loadedMemory,
			loaded_memory_name: typeof state.loadedMemoryIndex === 'number'
				? ((state.memoryNames && state.memoryNames[state.loadedMemoryIndex]) || `Memory ${state.loadedMemoryIndex + 1}`)
				: (state.loadedMemory || ''),
		}
		this.CHOICES_MEMORY.forEach((memory) => {
			values[`memory_${memory.id + 1}_name`] = state.memoryNames && state.memoryNames[memory.id] ? state.memoryNames[memory.id] : ''
		})
		this.TALLYDATA.forEach((input) => { values[`tally_${input.shortlabel}`] = state.tally ? state.tally[input.id] || 0 : 0 })
		this.AUDIO_METER_NAMES.forEach((meter, index) => {
			const id = `audio_meter_${meter.id.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`
			values[id] = state.audioMeters && state.audioMeters[index] !== undefined ? state.audioMeters[index] : ''
		})
		this.setVariableValues(values)
	},

	layerTallyValue: function (programState, previewState) {
		if (typeof programState !== 'boolean' || typeof previewState !== 'boolean') return ''
		return (programState ? 1 : 0) + (previewState ? 2 : 0)
	},
}
