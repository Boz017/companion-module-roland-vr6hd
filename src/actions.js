module.exports = {
	// ##########################
	// #### Instance Actions ####
	// ##########################
	initActions: function () {
		let self = this;
		let actions = {};
		const memoryChoices = typeof self.getMemoryChoices === 'function' ? self.getMemoryChoices() : self.CHOICES_MEMORY

		actions.run_macro = {
			name: 'Run Macro',
			options:
			[
				{
					type: 'number',
					label: 'Macro',
					id: 'macro',
					tooltip: '(1-100)',
					min: 1,
					max: 100,
					default: 1,
					step: 1,
					required: true,
					range: false
				}
			],
			callback: async function(action) {
				self.sendRawCommand(`MCREX:MACRO${action.options.macro};`)
			}
		}

		actions.input_assign = {
			name: 'Assign Input',
			options:
			[
				{
					type: 'dropdown',
					label: 'Input Channel',
					id: 'input',
					default: self.CHOICES_INPUTS[0].id,
					choices: self.CHOICES_INPUTS
				},
				{
					type: 'dropdown',
					label: 'Input Type',
					id: 'assign',
					default: self.CHOICES_INPUTSASSIGN[0].id,
					choices: self.CHOICES_INPUTSASSIGN
				}
			],
			callback: async function(action) {
				const input = Number(action.options.input)
				const value = self.inputAssignmentValue(action.options.assign)
				if (!self.CHOICES_INPUTS.some(choice => String(choice.id) === String(action.options.input)) || value === null) {
					self.log('warn', `Unsupported VR-6HD input assignment: ${action.options.assign}`)
					return
				}
				self.sendCommand(`0000${input.toString(16).padStart(2, '0').toUpperCase()}`, value.toString(16).padStart(2, '0').toUpperCase())
			}
		};

		actions.output_assign = {
			name: 'Assign Output',
			options:
			[
				{
					type: 'dropdown',
					label: 'Output',
					id: 'output',
					default: self.CHOICES_OUTPUTS[0].id,
					choices: self.CHOICES_OUTPUTS
				},
				{
					type: 'dropdown',
					label: 'Type',
					id: 'assign',
					default: self.CHOICES_OUTPUTSASSIGN[0].id,
					choices: self.CHOICES_OUTPUTSASSIGN
				}
			],
			callback: async function(action) {
				const address = self.outputAssignmentAddress(action.options.output)
				const value = self.outputAssignmentValue(action.options.assign)
				if (!address || value === null) {
					self.log('warn', `Unsupported VR-6HD output assignment: ${action.options.output}/${action.options.assign}`)
					return
				}
				self.sendCommand(address, value.toString(16).padStart(2, '0').toUpperCase())
			}
		};

		actions.aux_assign = {
			name: 'Assign Aux',
			options:
			[
				{
					type: 'dropdown',
					label: 'Input Type',
					id: 'assign',
					default: self.CHOICES_INPUTSAUXASSIGN[0].id,
					choices: self.CHOICES_INPUTSAUXASSIGN
				}
			],
			callback: async function(action) {
				const value = self.dthVideoSourceValue(action.options.assign)
				if (value === null) {
					self.log('warn', `Unsupported VR-6HD AUX source: ${action.options.assign}`)
					return
				}
				self.sendCommand('00000C', value.toString(16).padStart(2, '0').toUpperCase())
			}
		};

		actions.pnpkey_enable = {
			name: 'Set Key / DSK On Program or Preview',
			options:
			[
				{
					type: 'dropdown',
					label: 'Key or DSK',
					id: 'pinp',
					default: self.CHOICES_PINPDSK[0].id,
					choices: self.CHOICES_PINPDSK
				},
				{
					type: 'dropdown',
					label: 'Bus',
					id: 'bus',
					default: 'program',
					choices: [
						{ id: 'program', label: 'Program' },
						{ id: 'preview', label: 'Preview' },
					]
				},
				{
					type: 'dropdown',
					label: 'Enable/Disable',
					id: 'enable',
					default: 1,
					choices: [
						{ id: 0, label: 'Disable'},
						{ id: 1, label: 'Enable'}
					]
				}
			],
			callback: async function(action) {
				let options = action.options;
				const layerByChoice = { 18: 'PinP1', 19: 'PinP2', 22: 'DSK1' }
				// The old module's Sub Program options are not equivalent to Preview.
				const selectedChoice = Number(options.pinp)
				const layer = layerByChoice[selectedChoice]
				const bus = options.bus || 'program'
				if (!layer || !['program', 'preview'].includes(bus)) {
					self.log('warn', `Unsupported VR-6HD key/bus selection: ${options.pinp}/${bus}`)
					return
				}
				const command = layer === 'DSK1'
					? (bus === 'program' ? 'DSK' : 'DVW')
					: (bus === 'program' ? 'PPS' : 'PPW')
				if (![0, 1].some(value => String(value) === String(options.enable))) return
				const value = Number(options.enable) === 1 ? 'ON' : 'OFF'
				self.sendRawCommand(`${command}:${layer},${value};`)
				self.setLayerEnabled(layer, bus, value === 'ON')
			}
		};

		actions.pnpkey_toggle = {
			name: 'Toggle Key / DSK',
			options: [
				{
					type: 'dropdown',
					label: 'Key or DSK',
					id: 'layer',
					default: 'PinP1',
					choices: [
						{ id: 'PinP1', label: 'Key 1' },
						{ id: 'PinP2', label: 'Key 2' },
						{ id: 'DSK1', label: 'DSK 1' },
					]
				},
				{
					type: 'dropdown',
					label: 'Bus',
					id: 'bus',
					default: 'program',
					choices: [
						{ id: 'program', label: 'Program' },
						{ id: 'preview', label: 'Preview' },
					]
				},
			],
			callback: async function(action) {
				const { layer, bus } = action.options
				if (!['PinP1', 'PinP2', 'DSK1'].includes(layer) || !['program', 'preview'].includes(bus)) {
					self.log('warn', `Unsupported VR-6HD key/bus toggle: ${layer}/${bus}`)
					return
				}

				const state = self.state || {}
				const enabled = layer === 'DSK1'
					? (bus === 'program' ? state.dskProgram : state.dskPreview)
					: (bus === 'program' ? state.pinpProgram : state.pinpPreview)?.[layer]
				if (typeof enabled !== 'boolean') {
					const query = layer === 'DSK1'
						? (bus === 'program' ? 'QDSK:DSK1;' : 'QDVW:DSK1;')
						: `${bus === 'program' ? 'QPPS' : 'QPPW'}:${layer};`
					self.sendRawCommand(query)
					self.log('warn', `Cannot toggle ${layer} on ${bus} until its status is known; requested a fresh status.`)
					return
				}

				const command = layer === 'DSK1'
					? (bus === 'program' ? 'DSK' : 'DVW')
					: (bus === 'program' ? 'PPS' : 'PPW')
				const next = !enabled
				self.sendRawCommand(`${command}:${layer},${next ? 'ON' : 'OFF'};`)
				self.setLayerEnabled(layer, bus, next)
			},
		};

		actions.set_transition_type = {
			name: 'Set Transition Type',
			options:
			[
				{
					type: 'dropdown',
					label: 'Transition Type',
					id: 'type',
					default: self.CHOICES_TRANSITION_TYPES[0].id,
					choices: self.CHOICES_TRANSITION_TYPES
				}
			],
			callback: async function(action) {
				let options = action.options;
				let address = '000B00';

				let value = options.type.toString(16).padStart(2, '0').toUpperCase();
				self.sendCommand(address, value);
			}
		};

		actions.set_mix_type = {
			name: 'Set Mix Type',
			options:
			[
				{
					type: 'dropdown',
					label: 'Mix Type',
					id: 'type',
					default: self.CHOICES_MIX_TYPES[0].id,
					choices: self.CHOICES_MIX_TYPES
				}
			],
			callback: async function(action) {
				let options = action.options;
				let address = '000B01';

				let value = options.type.toString(16).padStart(2, '0').toUpperCase();
				self.sendCommand(address, value);
			}
		};

		actions.set_wipe_type = {
			name: 'Set Wipe Type',
			options:
			[
				{
					type: 'dropdown',
					label: 'Wipe Type',
					id: 'type',
					default: self.CHOICES_WIPE_TYPES[0].id,
					choices: self.CHOICES_WIPE_TYPES
				}
			],
			callback: async function(action) {
				let options = action.options;
				let address = '000B03';

				let value = options.type.toString(16).padStart(2, '0').toUpperCase();
				self.sendCommand(address, value);
			}
		};

		actions.set_wipe_direction = {
			name: 'Set Wipe Direction',
			options:
			[
				{
					type: 'dropdown',
					label: 'Wipe Direction',
					id: 'direction',
					default: self.CHOICES_WIPE_DIRECTIONS[0].id,
					choices: self.CHOICES_WIPE_DIRECTIONS
				}
			],
			callback: async function(action) {
				let options = action.options;
				let address = '000B05';

				let value = options.direction.toString(16).padStart(2, '0').toUpperCase();
				self.sendCommand(address, value);
			}
		};

		actions.set_pinp_source = {
			name: 'Set PnP & Key Source',
			options:
			[
				{
					type: 'dropdown',
					label: 'PnP/Key',
					id: 'pinp',
					default: self.CHOICES_PINP_KEYS[0].id,
					choices: self.CHOICES_PINP_KEYS
				},
				{
					type: 'dropdown',
					label: 'Input Type',
					id: 'assign',
					default: self.CHOICES_PINP_KEYS_INPUTSASSIGN[0].id,
					choices: self.CHOICES_PINP_KEYS_INPUTSASSIGN
				}
			],
			callback: async function(action) {
				const address = self.pinpKeyAddress(action.options.pinp)
				const value = self.dthVideoSourceValue(action.options.assign)
				if (!address || value === null) {
					self.log('warn', `Unsupported VR-6HD Key source assignment: ${action.options.pinp}/${action.options.assign}`)
					return
				}
				self.sendCommand(`${address}03`, value.toString(16).padStart(2, '0').toUpperCase())
			}
		};

		actions.set_pinp_type = {
			name: 'Set PnP & Key Type',
			options:
			[
				{
					type: 'dropdown',
					label: 'PnP/Key',
					id: 'pinp',
					default: self.CHOICES_PINP_KEYS[0].id,
					choices: self.CHOICES_PINP_KEYS
				},
				{
					type: 'dropdown',
					label: 'Key Type',
					id: 'key',
					default: self.CHOICES_PINP_TYPES[0].id,
					choices: self.CHOICES_PINP_TYPES
				}
			],
			callback: async function(action) {
				const address = self.pinpKeyAddress(action.options.pinp)
				const value = Number(action.options.key)
				if (!address || !Number.isInteger(value) || value < 0 || value > 3) return
				self.sendCommand(`${address}04`, value.toString(16).padStart(2, '0').toUpperCase())
			}
		};

		actions.set_dsk_key_source = {
			name: 'Set DSK Key Source',
			options:
			[
				{
					type: 'dropdown',
					label: 'DSK',
					id: 'dsk',
					default: self.CHOICES_DSK[0].id,
					choices: self.CHOICES_DSK
				},
				{
					type: 'dropdown',
					label: 'Input Type',
					id: 'assign',
					default: self.CHOICES_PINP_KEYS_INPUTSASSIGN[0].id,
					choices: self.CHOICES_PINP_KEYS_INPUTSASSIGN
				}
			],
			callback: async function(action) {
				if (Number(action.options.dsk) !== 31) return
				const value = self.dthVideoSourceValue(action.options.assign)
				if (value === null) {
					self.log('warn', `Unsupported VR-6HD DSK source: ${action.options.assign}`)
					return
				}
				self.sendCommand('000E04', value.toString(16).padStart(2, '0').toUpperCase())
			}
		};

		actions.set_dsk_fill_source = {
			name: 'Set DSK Fill Source',
			options:
			[
				{
					type: 'dropdown',
					label: 'DSK',
					id: 'dsk',
					default: self.CHOICES_DSK[0].id,
					choices: self.CHOICES_DSK
				},
				{
					type: 'dropdown',
					label: 'Input Type',
					id: 'assign',
					default: self.CHOICES_PINP_KEYS_INPUTSASSIGN[0].id,
					choices: self.CHOICES_PINP_KEYS_INPUTSASSIGN
				}
			],
			callback: async function(action) {
				if (Number(action.options.dsk) !== 31) return
				const value = self.dthVideoSourceValue(action.options.assign)
				if (value === null) {
					self.log('warn', `Unsupported VR-6HD DSK fill source: ${action.options.assign}`)
					return
				}
				self.sendCommand('000E05', value.toString(16).padStart(2, '0').toUpperCase())
			}
		};

		actions.set_dsk_type = {
			name: 'Set DSK Key Type',
			options:
			[
				{
					type: 'dropdown',
					label: 'DSK',
					id: 'dsk',
					default: self.CHOICES_DSK[0].id,
					choices: self.CHOICES_DSK
				},
				{
					type: 'dropdown',
					label: 'Key Type',
					id: 'key',
					default: self.CHOICES_DSK_TYPES[0].id,
					choices: self.CHOICES_DSK_TYPES
				}
			],
			callback: async function(action) {
				if (Number(action.options.dsk) !== 31) return
				const value = Number(action.options.key)
				if (!Number.isInteger(value) || value < 0 || value > 2) return
				self.sendCommand('000E06', value.toString(16).padStart(2, '0').toUpperCase())
			}
		};

		actions.set_dsk_mode = {
			name: 'Set DSK Mode',
			options: [{
				type: 'dropdown', label: 'Mode', id: 'mode',
				default: self.CHOICES_DSK_MODES[0].id, choices: self.CHOICES_DSK_MODES,
			}],
			callback: async function(action) {
				const mode = Number(action.options.mode)
				if (!Number.isInteger(mode) || mode < 0 || mode > 2) return
				self.sendCommand('000E03', mode.toString(16).padStart(2, '0').toUpperCase())
			},
		}

		actions.select_pgm = {
			name: 'Select PGM Source',
			options:
			[
				{
					type: 'dropdown',
					label: 'Source',
					id: 'input',
					default: self.CHOICES_VIDEO_SOURCES[0].id,
					choices: self.CHOICES_VIDEO_SOURCES
				}
			],
			callback: async function(action) {
				let options = action.options;
				const source = self.sourceName(options.input)
				if (!source) {
					self.log('warn', `Unsupported VR-6HD source: ${options.input}`)
					return
				}
				self.sendRawCommand('PGM:' + source + ';');
			}
		};

		actions.select_pvw = {
			name: 'Select PVW Source',
			options:
			[
				{
					type: 'dropdown',
					label: 'Source',
					id: 'input',
					default: self.CHOICES_VIDEO_SOURCES[0].id,
					choices: self.CHOICES_VIDEO_SOURCES
				}
			],
			callback: async function(action) {
				let options = action.options;
				const source = self.sourceName(options.input)
				if (!source) {
					self.log('warn', `Unsupported VR-6HD source: ${options.input}`)
					return
				}
				self.sendRawCommand('PST:' + source + ';');
			}
		};

		actions.select_aux = {
			name: 'Select AUX Source',
			options: [
				{
					type: 'dropdown', label: 'Source', id: 'source',
					default: self.CHOICES_VIDEO_SOURCES[0].id, choices: [
						...self.CHOICES_VIDEO_SOURCES,
						{ id: 'PGMLINK', label: 'PGM Link' },
					]
				}
			],
			callback: async function(action) {
				self.sendRawCommand(`AUX:AUX1,${action.options.source};`)
			}
		};

		actions.cut = {
			name: 'Cut Transition',
			options: [],
			callback: async function() { self.sendRawCommand('CUT;'); }
		};

		actions.auto_transition = {
			name: 'Auto Transition',
			options: [],
			callback: async function() { self.sendRawCommand('ATO;'); }
		};

		actions.toggle_freeze = {
			name: 'Toggle Freeze',
			options: [],
			callback: async function() { self.sendRawCommand('FRZ;'); }
		};

		actions.toggle_output_fade = {
			name: 'Toggle Output Fade',
			options: [],
			callback: async function() { self.sendRawCommand('FTB;'); }
		};

		actions.load_memory_trigger = {
			name: 'Load Memory Trigger',
			options:
			[
				{
					type: 'dropdown',
					label: 'Memory',
					id: 'memory',
					default: memoryChoices[0].id,
					choices: memoryChoices
				}
			],
			callback: async function(action) {
				let options = action.options;
				let address = '0A' + '00' + '00';
				let value = options.memory.toString(16).padStart(2, '0').toUpperCase();
				self.sendCommand(address, value);
			}
		};

		actions.refresh_memory_names = {
			name: 'Refresh Scene Memory Names',
			options: [],
			callback: async function() { self.refreshMemoryNames() }
		};

		actions.save_memory_trigger = {
			name: 'Save Memory Trigger',
			options:
			[
				{
					type: 'dropdown',
					label: 'Memory',
					id: 'memory',
					default: memoryChoices[0].id,
					choices: memoryChoices
				}
			],
			callback: async function(action) {
				let options = action.options;
				let address = '0A' + '00' + '01';
				let value = options.memory.toString(16).padStart(2, '0').toUpperCase();
				self.sendCommand(address, value);
			}
		};

		actions.initialize_memory_trigger = {
			name: 'Initialize Memory Trigger',
			options:
			[
				{
					type: 'dropdown',
					label: 'Memory',
					id: 'memory',
					default: memoryChoices[0].id,
					choices: memoryChoices
				}
			],
			callback: async function(action) {
				let options = action.options;
				let address = '0A' + '00' + '02';
				let value = options.memory.toString(16).padStart(2, '0').toUpperCase();
				self.sendCommand(address, value);
				clearTimeout(self._memoryNameRefreshTimer)
				self._memoryNameRefreshTimer = setTimeout(() => self.refreshMemoryNames(), 500)
			}
		};

		actions.audio_input_mute = {
			name: 'Set Audio Input Mute',
			options: [
				{ type: 'dropdown', label: 'Audio Input', id: 'input', default: self.CHOICES_AUDIO_INPUTS[0].id, choices: self.CHOICES_AUDIO_INPUTS },
				{ type: 'dropdown', label: 'Mute', id: 'mute', default: 'ON', choices: [{ id: 'ON', label: 'Mute' }, { id: 'OFF', label: 'Unmute' }] },
			],
			callback: async function(action) {
				const { input, mute } = action.options;
				self.sendRawCommand(`IAM:${input},${mute};`);
				self.state.audioMute = self.state.audioMute || {};
				self.state.audioMute[input] = mute === 'ON';
			},
		};

		actions.audio_input_solo = {
			name: 'Set Audio Input Solo',
			options: [
				{ type: 'dropdown', label: 'Audio Input', id: 'input', default: self.CHOICES_AUDIO_INPUTS[0].id, choices: self.CHOICES_AUDIO_INPUTS },
				{ type: 'dropdown', label: 'Solo', id: 'solo', default: 'ON', choices: [{ id: 'ON', label: 'Solo' }, { id: 'OFF', label: 'Unsolo' }] },
			],
			callback: async function(action) { self.sendRawCommand(`IAS:${action.options.input},${action.options.solo};`); },
		};

		actions.audio_input_level = {
			name: 'Set Audio Input Level',
			options: [
				{ type: 'dropdown', label: 'Audio Input', id: 'input', default: self.CHOICES_AUDIO_INPUTS[0].id, choices: self.CHOICES_AUDIO_INPUTS },
				{ type: 'number', label: 'Level (dB x10; -800 is -80 dB)', id: 'level', min: -800, max: 100, step: 1, default: 0 },
			],
			callback: async function(action) { self.sendRawCommand(`IAL:${action.options.input},${action.options.level};`); },
		};

		actions.audio_output_mute = {
			name: 'Set Audio Output Mute',
			options: [
				{ type: 'dropdown', label: 'Audio Output', id: 'output', default: 'MAIN', choices: self.CHOICES_AUDIO_OUTPUTS },
				{ type: 'dropdown', label: 'Mute', id: 'mute', default: 'ON', choices: [{ id: 'ON', label: 'Mute' }, { id: 'OFF', label: 'Unmute' }] },
			],
			callback: async function(action) {
				const { output, mute } = action.options;
				self.sendRawCommand(`OAM:${output},${mute};`);
				self.state.outputMute = self.state.outputMute || {};
				self.state.outputMute[output] = mute === 'ON';
			},
		};

		actions.audio_output_level = {
			name: 'Set Audio Output Level',
			options: [
				{ type: 'dropdown', label: 'Audio Output', id: 'output', default: 'MAIN', choices: self.CHOICES_AUDIO_OUTPUTS },
				{ type: 'number', label: 'Level (dB x10; -800 is -80 dB)', id: 'level', min: -800, max: 100, step: 1, default: 0 },
			],
			callback: async function(action) { self.sendRawCommand(`OAL:${action.options.output},${action.options.level};`); },
		};

		actions.video_player_control = {
			name: 'Video Player Control',
			options: [{ type: 'dropdown', label: 'Command', id: 'command', default: 'PLAY', choices: [
				{ id: 'PLAY', label: 'Play' }, { id: 'PAUSE', label: 'Pause' }, { id: 'RESUME', label: 'Resume' }, { id: 'STOP', label: 'Stop' },
			] }],
			callback: async function(action) { self.sendRawCommand(`VPL:${action.options.command};`); },
		};

		actions.video_player_type = {
			name: 'Set Video Player / SRT Input Type',
			options: [{ type: 'dropdown', label: 'Type', id: 'type', default: 'V.PLAYER', choices: [{ id: 'V.PLAYER', label: 'Video Player' }, { id: 'SRT', label: 'SRT Input' }] }],
			callback: async function(action) { self.sendRawCommand(`PBTY:${action.options.type};`); },
		};

		actions.srt_input_control = {
			name: 'Start / Stop SRT Input',
			options: [{ type: 'dropdown', label: 'Command', id: 'command', default: 'START', choices: [{ id: 'START', label: 'Start' }, { id: 'STOP', label: 'Stop' }] }],
			callback: async function(action) { self.sendRawCommand(`SRTISS:${action.options.command};`); },
		};

		const controlStream = (type, command) => {
			self.sendRawCommand(`${type === 'SRT' ? 'SRTOSS' : 'STROA'}:${command};`)
			// Don't let another press toggle from the previous stable state.
			if (self.state.streamType === type) {
				self.state.streamStatus = command === 'START' ? 'STARTING' : 'STOPPING'
				self.checkFeedbacks()
				self.checkVariables()
			}
		}

		actions.stream_record_type = {
			name: 'Set Stream & Record Type',
			options: [{ type: 'dropdown', label: 'Type', id: 'type', default: 'RTMP', choices: [{ id: 'RTMP', label: 'RTMP Stream / Record' }, { id: 'SRT', label: 'SRT Out' }] }],
			callback: async function(action) {
				self.sendRawCommand(`STRTY:${action.options.type};`)
				self.state.streamType = ''
				self.state.streamStatus = ''
				self.checkFeedbacks()
				self.checkVariables()
				self.sendRawCommands(['QSTRTY;', 'QSTRST;'])
			},
		};

		actions.stream_record_control = {
			name: 'Start / Stop Stream & Record',
			options: [{ type: 'dropdown', label: 'Command', id: 'command', default: 'START', choices: [{ id: 'START', label: 'Start' }, { id: 'STOP', label: 'Stop' }] }],
			callback: async function(action) { controlStream('RTMP', action.options.command) },
		};

		actions.stream_record_toggle = {
			name: 'Toggle Stream & Record',
			options: [],
			callback: async function() {
				const status = String(self.state && self.state.streamStatus || '').trim().toUpperCase()
				const streamType = String(self.state && self.state.streamType || '').trim().toUpperCase()
				if (!['RTMP', 'SRT'].includes(streamType)) {
					self.sendRawCommands(['QSTRTY;', 'QSTRST;'])
					self.log('warn', 'Cannot toggle Stream & Record until the current stream type is known.')
					return
				}
				if (status === 'STOP' || status === 'ONAIR') {
					controlStream(streamType, status === 'STOP' ? 'START' : 'STOP')
				} else if (status === 'STARTING' || status === 'STOPPING') {
					if (!self.INTERVAL) self.sendRawCommands(['QSTRTY;', 'QSTRST;'])
				} else {
					// Request a fresh status so the next press can act on known state.
					self.sendRawCommands(['QSTRTY;', 'QSTRST;'])
					self.log('warn', `Cannot toggle Stream & Record until status is known (current status: ${status || 'unknown'}).`)
				}
			},
		};

		actions.srt_output_control = {
			name: 'Start / Stop SRT Output',
			options: [{ type: 'dropdown', label: 'Command', id: 'command', default: 'START', choices: [{ id: 'START', label: 'Start' }, { id: 'STOP', label: 'Stop' }] }],
			callback: async function(action) { controlStream('SRT', action.options.command) },
		};

		actions.audio_player_control = {
			name: 'Audio Player Control',
			options: [
				{ type: 'dropdown', label: 'Player', id: 'player', default: 'A-1', choices: [
					...Array.from({ length: 6 }, (_, i) => ({ id: `A-${i + 1}`, label: `Player A ${i + 1}` })),
					...Array.from({ length: 6 }, (_, i) => ({ id: `B-${i + 1}`, label: `Player B ${i + 1}` })),
				] },
				{ type: 'dropdown', label: 'Command', id: 'command', default: 'PLAY', choices: [
					{ id: 'PLAY', label: 'Play' }, { id: 'PAUSE', label: 'Pause' }, { id: 'RESUME', label: 'Resume' }, { id: 'STOP', label: 'Stop' },
				] },
			],
			callback: async function(action) { self.sendRawCommand(`APL:${action.options.player},${action.options.command};`); },
		};

		// Unavailable legacy choices are retained as an inert action so they
		// can be identified and replaced without controlling the wrong output.
		actions.legacy_unsupported = {
			name: 'Legacy Action (requires review)',
			options: [{ type: 'textinput', id: 'detail', label: 'Original action and options', default: '' }],
			callback: async function(action) {
				self.log('warn', `Legacy VR-6HD action requires review: ${action.options.detail}`)
			},
		}

		// Companion imports can bypass the UI's dropdown constraints. Reject
		// unsupported values rather than allowing them to address another port.
		for (const [actionId, definition] of Object.entries(actions)) {
			const callback = definition.callback
			definition.callback = async function(action) {
				const options = { ...action.options }
				if (actionId !== 'legacy_unsupported' && !self._authenticated) {
					self.log('warn', 'VR-6HD action ignored: not authenticated.')
					return
				}
				for (const option of definition.options) {
					if (actionId === 'pnpkey_enable' && option.id === 'bus' && options.bus == null) options.bus = 'program'
					if (['select_pgm', 'select_pvw'].includes(actionId) && option.id === 'input') {
						options.input = self.sourceName(options.input)
					}
					if (option.type === 'dropdown') {
						const choice = self.findChoice(option.choices, options[option.id])
						if (!choice) {
							self.log('warn', `Unsupported VR-6HD option: ${actionId}/${option.id}=${options[option.id]}`)
							return
						}
						options[option.id] = choice.id
					} else if (option.type === 'number') {
						const raw = options[option.id]
						const value = typeof raw === 'string' && /^-?\d+$/.test(raw) ? Number(raw) : raw
						if (!Number.isInteger(value) || value < option.min || value > option.max) {
							self.log('warn', `Invalid VR-6HD number: ${actionId}/${option.id}`)
							return
						}
						options[option.id] = value
					}
				}
				return callback({ ...action, options })
			}
		}

		this.setActionDefinitions(actions);
	}
}
