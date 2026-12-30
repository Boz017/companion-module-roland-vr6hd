const assert = require('node:assert/strict')
const { test } = require('node:test')
const { InstanceStatus, validateManifest } = require('@companion-module/base')
const { runThroughUpgradeScripts } = require('../node_modules/@companion-module/base/dist/internal/upgrade')
const upgradeScripts = require('../src/upgrades')

function instance() {
	const self = {
		...require('../src/constants'),
		...require('../src/actions'),
		...require('../src/feedbacks'),
		...require('../src/presets'),
		...require('../src/variables'),
		...require('../src/utils'),
		state: {},
		config: { verbose: false, password: 'test-password', poll_interval: 0 },
		_authenticated: true,
		sent: [],
		logged: [],
		log(level, message) { this.logged.push([level, message]) },
		updateStatus(status) { this.status = status },
		checkFeedbacks() {},
		setActionDefinitions(definitions) { this.actions = definitions },
		setFeedbackDefinitions(definitions) { this.feedbacks = definitions },
		setPresetDefinitions(definitions) { this.presets = definitions },
		setVariableDefinitions(definitions) { this.variables = definitions },
		setVariableValues(values) { this.values = values },
	}
	self.socket = { isConnected: true, send: async (payload) => { self.sent.push(payload); return true } }
	self.initActions()
	self.initFeedbacks()
	self.initVariables()
	self.initPresets()
	return self
}
async function act(self, actionId, options = {}) {
	await self.actions[actionId].callback({ actionId, options })
}
function feedback(self, feedbackId, options = {}) {
	return self.feedbacks[feedbackId].callback({ options })
}

test('Companion manifest is valid and module versions agree', () => {
	const manifest = require('../companion/manifest.json')
	assert.doesNotThrow(() => validateManifest(manifest))
	assert.equal(manifest.id, 'roland-vr6hd')
	assert.equal(manifest.version, require('../package.json').version)
	assert.equal(manifest.version, require('../package-lock.json').version)
})

test('all preset actions and feedbacks refer to valid definitions and choices', () => {
	const self = instance()
	assert.ok(Object.keys(self.presets).length > 100)
	function validate(definition, options) {
		assert.ok(definition)
		for (const option of definition.options) {
			assert.ok(Object.hasOwn(options, option.id), option.id)
			if (option.choices) assert.ok(option.choices.some(choice => choice.id === options[option.id]))
		}
	}
	for (const preset of Object.values(self.presets)) {
		for (const item of preset.feedbacks) validate(self.feedbacks[item.feedbackId], item.options)
		for (const step of preset.steps) {
			for (const item of [...step.down, ...step.up]) validate(self.actions[item.actionId], item.options)
		}
	}
})

test('valid legacy PGM/PVW sources retain their meaning', async () => {
	const self = instance()
	await act(self, 'select_pgm', { input: 0 })
	await act(self, 'select_pvw', { input: '12' })
	await act(self, 'select_pvw', { input: 28 })
	await act(self, 'select_pgm', { input: 34 })
	assert.deepEqual(self.sent, ['PGM:HDMI1;\n', 'PST:STILL1;\n', 'PST:V.PLAYER;\n', 'PGM:INPUT6;\n'])
})

test('unsupported legacy output, input, transition and Sub Program options never write', async () => {
	const self = instance()
	await act(self, 'select_pgm', { input: 6 })
	await act(self, 'input_assign', { input: 6, assign: 0 })
	await act(self, 'input_assign', { input: 0, assign: 31 })
	await act(self, 'output_assign', { output: 8, assign: 5 })
	await act(self, 'pnpkey_enable', { pinp: 24, enable: 1 })
	await act(self, 'set_transition_type', { type: 3 })
	assert.deepEqual(self.sent, [])
	assert.equal(self.logged.filter(([level]) => level === 'warn').length, 6)
})

test('assignments translate stable choice IDs to real device values', async () => {
	const self = instance()
	await act(self, 'input_assign', { input: 5, assign: 12 })
	await act(self, 'input_assign', { input: 0, assign: 'NA' })
	await act(self, 'output_assign', { output: 8, assign: 6 })
	await act(self, 'aux_assign', { assign: 28 })
	assert.deepEqual(self.sent, ['DTH:000005,06;\n', 'DTH:000000,17;\n', 'DTH:000006,05;\n', 'DTH:00000C,16;\n'])
})

test('malformed imports cannot select a live input, overwrite a scene or round to another macro', async () => {
	const self = instance()
	for (const input of [false, true, [], [1], ' ', '0x1', null]) await act(self, 'select_pgm', { input })
	await act(self, 'save_memory_trigger', { memory: [0] })
	await act(self, 'initialize_memory_trigger', { memory: [1] })
	await act(self, 'run_macro', { macro: 1.5 })
	await act(self, 'audio_input_level', { input: 'XLR1', level: ' ' })
	await act(self, 'run_macro', { macro: '100' })
	await act(self, 'audio_input_level', { input: 'XLR1', level: '-60' })
	assert.deepEqual(self.sent, ['MCREX:MACRO100;\n', 'IAL:XLR1,-60;\n'])
})

test('saved Program key action defaults to Program, explicit Preview stays Preview', async () => {
	const self = instance()
	await act(self, 'pnpkey_enable', { pinp: 18, enable: 1 })
	await act(self, 'pnpkey_enable', { pinp: 22, bus: 'preview', enable: 0 })
	assert.deepEqual(self.sent, ['PPS:PinP1,ON;\n', 'DVW:DSK1,OFF;\n'])
})

test('upgrade runner migrates the original source identifiers and preserves unsupported actions for review', () => {
	const actions = {
		a: { id: 'a', controlId: 'button-a', actionId: 'select_pgm', options: { input: 12 }, upgradeIndex: 0 },
		b: { id: 'b', controlId: 'button-b', actionId: 'pnpkey_enable', options: { pinp: 18, enable: 1 }, upgradeIndex: 0 },
		c: { id: 'c', controlId: 'button-c', actionId: 'pnpkey_enable', options: { pinp: 24, enable: 1 }, upgradeIndex: 0 },
		d: { id: 'd', controlId: 'button-d', actionId: 'output_assign', options: { output: 8, assign: 5 }, upgradeIndex: 0 },
		e: { id: 'e', controlId: 'button-e', actionId: 'output_assign', options: { output: 8, assign: 6 }, upgradeIndex: 0 },
		f: { id: 'f', controlId: 'button-f', actionId: 'input_assign', options: { input: 0, assign: 31 }, upgradeIndex: 0 },
		g: { id: 'g', controlId: 'button-g', actionId: 'select_pvw', options: { input: 'HDMI1' }, upgradeIndex: 0 },
	}
	const result = runThroughUpgradeScripts(actions, {}, 0, upgradeScripts, { host: 'device' })
	assert.equal(result.updatedActions.a.options.input, 'STILL1')
	assert.equal(result.updatedActions.b.options.bus, 'program')
	assert.equal(result.updatedActions.c.actionId, 'legacy_unsupported')
	assert.match(result.updatedActions.c.options.detail, /pnpkey_enable/)
	assert.equal(result.updatedActions.d.actionId, 'legacy_unsupported')
	assert.equal(result.updatedActions.e.options.assign, 6)
	assert.equal(result.updatedActions.f.actionId, 'legacy_unsupported')
	assert.equal(result.updatedActions.g.options.input, 'HDMI1')
	assert.equal(result.updatedConfig.poll_interval, 1000)
})

test('legacy review action is inert even when disconnected', async () => {
	const self = instance()
	self._authenticated = false
	await act(self, 'legacy_unsupported', { detail: 'previous option' })
	assert.deepEqual(self.sent, [])
	assert.match(self.logged.at(-1)[1], /requires review/)
})

test('removed camera controls and malformed selections retain their settings for manual review', () => {
	const actions = {
		a: { id: 'a', actionId: 'camera_control_pan', options: { camera: 1, direction: 'left' } },
		b: { id: 'b', actionId: 'select_pgm', options: { input: false } },
		c: { id: 'c', actionId: 'save_memory_trigger', options: { memory: [0] } },
	}
	const { updatedActions } = runThroughUpgradeScripts(actions, {}, 0, upgradeScripts, { poll_interval: 0 })
	for (const id of ['a', 'b', 'c']) assert.equal(updatedActions[id].actionId, 'legacy_unsupported')
	assert.match(updatedActions.a.options.detail, /camera_control_pan.*left/)
})

test('partial replies and ASCII control bytes update tally and variables correctly', () => {
	const self = instance()
	self.receiveData('\x02PGM:HD')
	assert.equal(self.values.pgm_source, '')
	self.receiveData('MI1;\x03\x02PST:HDMI2;\x03TLY:3,2;')
	assert.equal(self.values.pgm_source, 'VIDEO 1')
	assert.equal(self.values.preview_source, 'VIDEO 2')
	assert.equal(self.values.tally_video1, 3)
	assert.equal(feedback(self, 'tally', { input: 0, state: 'program' }), true)
	assert.equal(feedback(self, 'tally', { input: 0, state: 'preview' }), true)
	assert.equal(feedback(self, 'pgm_source', { source: 'HDMI1' }), true)
	assert.equal(feedback(self, 'preview_source', { source: 'HDMI2' }), true)
	self.receiveData('PST:HDMI1;')
	assert.equal(feedback(self, 'preview_source', { source: 'HDMI1' }), false)
})

test('key toggle requests fresh status when unknown and only toggles known state', async () => {
	const self = instance()
	await act(self, 'pnpkey_toggle', { layer: 'PinP1', bus: 'program' })
	assert.deepEqual(self.sent, ['QPPS:PinP1;\n'])
	self.receiveData('PPS:PinP1,ON;PPW:PinP1,ON;')
	assert.equal(self.values.key1_tally, 3)
	await act(self, 'pnpkey_toggle', { layer: 'PinP1', bus: 'program' })
	assert.equal(self.sent.at(-1), 'PPS:PinP1,OFF;\n')
	assert.equal(self.values.key1_tally, 2)
})

test('stream toggle uses the correct mode and waits during transitions', async () => {
	const self = instance()
	self.INTERVAL = true
	await act(self, 'stream_record_toggle')
	assert.equal(self.sent.at(-1), 'QSTRTY;\nQSTRST;\n')
	self.receiveData('STRTY:RTMP;STRST:STOP;')
	await act(self, 'stream_record_toggle')
	assert.equal(self.sent.at(-1), 'STROA:START;\n')
	const count = self.sent.length
	await act(self, 'stream_record_toggle')
	assert.equal(self.sent.length, count)
	self.receiveData('STRTY:SRT;STRST:ONAIR;')
	assert.equal(feedback(self, 'stream_on_air'), true)
	await act(self, 'stream_record_toggle')
	assert.equal(self.sent.at(-1), 'SRTOSS:STOP;\n')
})

test('a mode change invalidates the previous stream state and a toggle can refresh with polling off', async () => {
	const self = instance()
	self.receiveData('STRTY:RTMP;STRST:ONAIR;')
	await act(self, 'stream_record_type', { type: 'SRT' })
	assert.equal(self.values.stream_status, '')
	await act(self, 'stream_record_toggle')
	assert.equal(self.sent.at(-1), 'QSTRTY;\nQSTRST;\n')
	assert.ok(!self.sent.includes('STROA:STOP;\n'))
	self.receiveData('STRTY:SRT;STRST:STOP;')
	await act(self, 'srt_output_control', { command: 'START' })
	await act(self, 'stream_record_toggle')
	assert.deepEqual(self.sent.slice(-2), ['SRTOSS:START;\n', 'QSTRTY;\nQSTRST;\n'])
})

test('polls only the active player and clears inactive feedback even if old replies arrive late', (t) => {
	const self = instance()
	self.config.poll_interval = 1000
	t.after(() => self.stopPolling())
	self.startInterval()
	assert.match(self.sent[0], /QPBTY;/)
	assert.doesNotMatch(self.sent[0], /QVPS;|QSRTIST;/)
	self.receiveData('PBTY:V.PLAYER;ACK;VPS:PLAY;VPSTB:OK;')
	assert.equal(self.sent.at(-1), 'QVPS;\nVPSTB;\n')
	assert.equal(feedback(self, 'video_player_playing'), true)
	self.receiveData('PBTY:SRT;VPS:PLAY;VPSTB:OK;SRTIST:STARTED;SRTISTB:OK;')
	assert.equal(self.sent.at(-1), 'QSRTIST;\nSRTISTB;\n')
	assert.equal(feedback(self, 'video_player_playing'), false)
	assert.equal(feedback(self, 'video_player_ready'), false)
	assert.equal(feedback(self, 'srt_in_started'), true)
	self.receiveData('PBTY:V.PLAYER;SRTIST:STARTED;')
	assert.equal(feedback(self, 'srt_in_started'), false)
	assert.equal(self.values.srt_in_ready, '')
	self.resetConnectionState()
	assert.equal(self.INTERVAL, null)
})

test('scene memory names and loaded-memory status are decoded', () => {
	const self = instance()
	self.receiveData('DTH:600000,53756E6461792020;DTH:0A0003,00;')
	assert.equal(self.values.memory_1_name, 'Sunday')
	assert.equal(self.values.loaded_memory_number, 1)
	assert.equal(self.values.loaded_memory_name, 'Sunday')
	assert.equal(self.getMemoryChoices()[0].label, '1: Sunday')
	self.receiveData('DTH:600100,41;DTH:600101,42;')
	assert.equal(self.values.memory_2_name, 'AB')
	self.receiveData('DTH:0A0003,7F;DTH:0A0003,FF;')
	assert.equal(self.values.loaded_memory_name, 'Last Memory')
})

test('disconnect cancels a pending scene name refresh and device errors are visible', async () => {
	const self = instance()
	await act(self, 'initialize_memory_trigger', { memory: 31 })
	assert.deepEqual(self.sent, ['DTH:0A0002,1F;\n'])
	assert.ok(self._memoryNameRefreshTimer)
	self.receiveData('ERR:4;')
	assert.match(self.logged.at(-1)[1], /error 4/)
	self.resetConnectionState()
	assert.equal(self._memoryNameRefreshTimer, null)
})

test('SPLV uses whole dB and only valid readings above the threshold trigger feedback', () => {
	const self = instance()
	self.receiveData('SPLV:-15,-INF,-60,-20,,0;')
	assert.equal(self.values.audio_meter_xlr1, '-15')
	const over = meter => feedback(self, 'audio_meter_over', { meter, threshold: -20 })
	assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(over), [true, false, false, false, false, true, false])
})

test('invalid or incomplete layer status cannot turn a toggle into an ON command', async () => {
	const self = instance()
	self.receiveData('PPS:PinP1,ON;PPS:PinP1;DVW:DSK1,UNKNOWN;DVW:DSK2,OFF;')
	await act(self, 'pnpkey_toggle', { layer: 'PinP1', bus: 'program' })
	await act(self, 'pnpkey_toggle', { layer: 'DSK1', bus: 'preview' })
	assert.deepEqual(self.sent, ['QPPS:PinP1;\n', 'QDVW:DSK1;\n'])
})

test('connection errors report a valid Companion status', () => {
	const self = instance()
	for (const code of ['ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET']) {
		self.handleError({ code })
		assert.equal(self.status, InstanceStatus.ConnectionFailure)
	}
	self.handleError(new Error('unknown'))
	assert.equal(self.status, InstanceStatus.UnknownError)
})

test('connection resets discard stale tally, stream and key status; actions wait for authentication', async () => {
	const self = instance()
	self.receiveData('PGM:HDMI1;STRTY:RTMP;STRST:ONAIR;PPS:PinP1,ON;')
	self.resetConnectionState()
	assert.equal(self.values.pgm_source, '')
	assert.equal(self.values.stream_status, '')
	assert.equal(self.values.key1_tally, '')
	await act(self, 'stream_record_toggle')
	assert.deepEqual(self.sent, [])
})

test('fragmented password prompt and welcome authenticate before polling', () => {
	const self = instance()
	self._authenticated = false
	self.config.verbose = true
	self.refreshMemoryNames = () => {}
	self.receiveData('Enter pass')
	assert.equal(self.sent.length, 0)
	self.receiveData('word:')
	assert.equal(self.sent.at(-1), 'test-password\n')
	self.receiveData('test-password\r\nWelcome to VR-')
	self.receiveData('6HD.\r\n\x02VER:VR-6HD,2.20;')
	assert.equal(self._authenticated, true)
	assert.equal(self.values.version, '2.20')
	assert.doesNotMatch(JSON.stringify(self.logged), /test-password/)
	assert.deepEqual(self.sent.slice(1), ['VER;\n', 'RQH:0A0003,000001;\n'])
	assert.equal(self.INTERVAL, null)
})
