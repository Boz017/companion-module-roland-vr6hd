const { InstanceStatus, TCPHelper } = require('@companion-module/base')

module.exports = {
	init_tcp: function() {
		this.resetConnectionState()
		if (this.socket !== undefined) {
			this.socket.destroy()
			delete this.socket
		}

		const port = this.config.port ?? 8023
		if (!this.config.host) {
			this.updateStatus(InstanceStatus.BadConfig, 'Enter the IP address of the VR-6HD.')
			return
		}

		this.log('info', `Opening connection to ${this.config.host}:${port}`)
		this.socket = new TCPHelper(this.config.host, port)

		this.socket.on('error', (err) => {
			this.resetConnectionState()
			this.handleError(err)
		})
		this.socket.on('connect', () => {
			this.resetConnectionState()
			this.updateStatus(InstanceStatus.Connecting)
		})
		this.socket.on('end', () => {
			this.resetConnectionState()
			this.updateStatus(InstanceStatus.Connecting)
		})
		this.socket.on('data', (buffer) => this.receiveData(buffer.toString('utf8')))
	},

	stopPolling: function() {
		clearInterval(this.INTERVAL)
		clearTimeout(this._memoryNameRefreshTimer)
		this.INTERVAL = null
		this._memoryNameRefreshTimer = null
	},

	resetConnectionState: function() {
		this.stopPolling()
		this._authenticated = false
		this._rxBuffer = ''
		this.state = {}
		this.MODEL = ''
		this.VERSION = ''
		this.initActions()
		this.checkFeedbacks()
		this.checkVariables()
	},

	handleError: function(err) {
		const messages = {
			ECONNREFUSED: 'Connection refused. Check the VR-6HD IP address and LAN settings.',
			ETIMEDOUT: 'Connection timed out. Check the VR-6HD network connection.',
			ECONNRESET: 'The VR-6HD connection was reset.',
		}
		const message = messages[err.code] || String(err)
		this.log('error', message)
		this.updateStatus(messages[err.code] ? InstanceStatus.ConnectionFailure : InstanceStatus.UnknownError, message)
	},

	sendCommand: function(address, value) {
		this.sendRawCommand(`DTH:${address},${value};`)
	},

	findChoice: function(choices, value) {
		if (typeof value !== 'number' && typeof value !== 'string') return undefined
		return choices.find(choice => String(choice.id) === String(value))
	},

	sourceName: function(source) {
		const value = typeof source === 'string' && /^\d+$/.test(source) ? Number(source) : source
		if (Number.isInteger(value)) {
			if (value >= 0 && value <= 5) return `HDMI${value + 1}`
			if (value >= 12 && value <= 27) return `STILL${value - 11}`
			if (value === 28) return 'V.PLAYER'
			if (value >= 29 && value <= 34) return `INPUT${value - 28}`
		}
		return this.CHOICES_VIDEO_SOURCES.some((choice) => choice.id === source) ? source : null
	},

	inputAssignmentValue: function(choiceId) {
		if (choiceId === 'NA') return 23
		const id = choiceId === '' || choiceId == null ? NaN : Number(choiceId)
		if (!Number.isInteger(id)) return null
		if (id >= 0 && id <= 5) return id
		if (id >= 12 && id <= 27) return id - 6
		if (id === 28) return 22
		return null
	},

	dthVideoSourceValue: function(choiceId) {
		const id = choiceId === '' || choiceId == null ? NaN : Number(choiceId)
		if (!Number.isInteger(id)) return null
		if (id >= 0 && id <= 5) return id
		if (id >= 12 && id <= 27) return id - 6
		if (id === 28) return 22
		if (id >= 29 && id <= 34) return id - 6
		return null
	},

	outputAssignmentValue: function(choiceId) {
		const id = choiceId === '' || choiceId == null ? NaN : Number(choiceId)
		if (Number.isInteger(id) && id >= 0 && id <= 4) return id
		return id === 6 ? 5 : null // Legacy Still-View choice maps to the VR-6HD value.
	},

	outputAssignmentAddress: function(choiceId) {
		const addresses = { 8: '000006', 9: '000007', 10: '000008', 14: '000009', 15: '00000A', 16: '00000B' }
		return addresses[Number(choiceId)] || null
	},

	pinpKeyAddress: function(choiceId) {
		const id = Number(choiceId)
		if (id === 21) return '000C'
		if (id === 22) return '000D'
		return null
	},

	setLayerEnabled: function(layer, bus, enabled) {
		if (!this.state) this.state = {}
		if (layer === 'DSK1') {
			if (bus === 'program') this.state.dskProgram = enabled
			else this.state.dskPreview = enabled
		} else {
			const property = bus === 'program' ? 'pinpProgram' : 'pinpPreview'
			this.state[property] = this.state[property] || {}
			this.state[property][layer] = enabled
		}
		this.checkFeedbacks('key_on_air')
		this.checkVariables()
	},

	sourceLabel: function(source) {
		const match = /^HDMI([1-6])$/.exec(String(source || '').toUpperCase())
		return match ? `VIDEO ${match[1]}` : String(source || '')
	},

	requestData: function(address, size) {
		this.sendRawCommand(`RQH:${address},${size};`)
	},

	getMemoryChoices: function() {
		const names = (this.state && this.state.memoryNames) || []
		return this.CHOICES_MEMORY.map((memory) => {
			const name = String(names[memory.id] || '').trim()
			return { id: memory.id, label: name ? `${memory.id + 1}: ${name}` : `Memory ${memory.id + 1}` }
		})
	},

	refreshMemoryNames: function() {
		if (!this._authenticated || !this.socket || !this.socket.isConnected) return
		if (this._memoryNameRefreshTimer) clearTimeout(this._memoryNameRefreshTimer)

		let memoryIndex = 0
		const requestNextName = () => {
			if (!this.socket || !this.socket.isConnected) {
				this._memoryNameRefreshTimer = null
				return
			}
			if (memoryIndex >= this.CHOICES_MEMORY.length) {
				this._memoryNameRefreshTimer = null
				this.initActions()
				this.checkVariables()
				return
			}

			const memoryHex = memoryIndex.toString(16).padStart(2, '0').toUpperCase()
			this.requestData(`60${memoryHex}00`, '000008')
			memoryIndex++
			this._memoryNameRefreshTimer = setTimeout(requestNextName, memoryIndex >= this.CHOICES_MEMORY.length ? 250 : 100)
		}

		requestNextName()
	},

	sendRawCommand: function(command) {
		this.sendRawCommands([command])
	},

	sendRawCommands: function(commands) {
		const socket = this.socket
		if (!this._authenticated || !socket?.isConnected) {
			if (this.config.verbose) this.log('warn', 'Unable to send: Socket not connected.')
			return
		}
		const payload = commands.map((command) => {
			const value = String(command).trim()
			return value.endsWith(';') ? value : value + ';'
		}).join('\n') + '\n'
		if (this.config.verbose) this.log('debug', 'Sending: ' + payload)
		socket.send(payload).catch((error) => {
			if (socket === this.socket) this.handleError(error)
		})
	},

	receiveData: function(data) {
		this._rxBuffer = (this._rxBuffer || '') + data
		// Discard login banners and echoed credentials before logging or parsing replies.
		while (!this._authenticated) {
			const prompt = /Enter password:|Welcome to VR-6HD\./.exec(this._rxBuffer)
			if (!prompt) {
				this._rxBuffer = this._rxBuffer.slice(-32)
				return
			}
			this._rxBuffer = this._rxBuffer.slice(prompt.index + prompt[0].length)
			this.updateData(prompt[0])
		}
		const end = this._rxBuffer.lastIndexOf(';')
		if (end !== -1) {
			const complete = this._rxBuffer.slice(0, end + 1)
			this._rxBuffer = this._rxBuffer.slice(end + 1)
			this.updateData(complete)
		}
	},

	updateData: function(data) {
		// The VR-6HD wraps each remote-protocol reply in ASCII control bytes
		// (for example, STX before `PGM:`). Remove those bytes before matching
		// command names, otherwise replies look like `\x02PGM` and are ignored.
		const normalizedData = String(data).replace(/[\x00-\x1F\x7F]/g, '')
		if (this.config.verbose) this.log('debug', normalizedData)
		if (normalizedData.trim() === 'Enter password:') {
			this.updateStatus(InstanceStatus.UnknownWarning, 'Authenticating')
			this.log('info', 'Sending network password.')
			this.socket.send(this.config.password + '\n').catch((error) => this.handleError(error))
			return
		}
		if (normalizedData.trim() === 'Welcome to VR-6HD.') {
			this._authenticated = true
			this.updateStatus(InstanceStatus.Ok)
			this.log('info', 'Authenticated.')
			this.sendRawCommand('VER')
			this.startInterval()
			if (!this.INTERVAL) this.requestData('0A0003', '000001')
			this.refreshMemoryNames()
			return
		}
		try {
			for (const frame of normalizedData.split(';')) {
				const separator = frame.indexOf(':')
				if (separator < 0) continue
				const command = frame.slice(0, separator).trim().toUpperCase()
				const params = frame.slice(separator + 1).split(',').map((value) => value.trim())
				this.updateDeviceState(command, params)
			}
			this.checkFeedbacks()
			this.checkVariables()
		} catch (error) {
			this.log('error', 'Error parsing incoming data: ' + error)
			this.log('error', 'Data: ' + normalizedData)
		}
	},

	startInterval: function() {
		if (this.INTERVAL) clearInterval(this.INTERVAL)
		this.INTERVAL = null
		const interval = Number(this.config.poll_interval === undefined ? 1000 : this.config.poll_interval)
		if (!Number.isFinite(interval) || interval <= 0) return
		const poll = () => {
			if (!this.socket || !this.socket.isConnected) return
			this.sendRawCommands([
				'TLY;', 'QPGM;', 'QPST;', 'QPPS:PinP1;', 'QPPS:PinP2;', 'QPPW:PinP1;', 'QPPW:PinP2;',
				'QDSK:DSK1;', 'QDVW:DSK1;', 'QSTRTY;', 'QSTRST;', 'QSTRTM;', 'STRSTB;',
				'QPBTY;', 'SPLV;',
				'RQH:0A0003,000001;',
			])
		}
		poll()
		this.INTERVAL = setInterval(poll, Math.min(10000, Math.max(250, interval)))
	},

	updateDeviceState: function(command, params) {
		if (!this.state) this.state = {}
		const state = this.state
		if (command === 'ERR') {
			this.log('warn', `VR-6HD rejected a command (error ${params[0]}).`)
		} else if (command === 'VER') {
			this.MODEL = params[0] || ''
			this.VERSION = params[1] || ''
		} else if (command === 'TLY') {
			state.tally = params.map((value) => Number(value))
		} else if (command === 'PGM') {
			state.pgmSource = params[0] || ''
			state.pgmInput = params[1] || ''
		} else if (command === 'PST') {
			state.pstSource = params[0] || ''
			state.pstInput = params[1] || ''
		} else if (command === 'PPS' || command === 'PPW') {
			if (!['PinP1', 'PinP2'].includes(params[0])) return
			const property = command === 'PPS' ? 'pinpProgram' : 'pinpPreview'
			state[property] = state[property] || {}
			state[property][params[0]] = ['ON', 'OFF'].includes(params[1]) ? params[1] === 'ON' : undefined
		} else if (command === 'DSK' || command === 'DVW') {
			if (params[0] !== 'DSK1') return
			const property = command === 'DSK' ? 'dskProgram' : 'dskPreview'
			state[property] = ['ON', 'OFF'].includes(params[1]) ? params[1] === 'ON' : undefined
		} else if (command === 'STRST') {
			state.streamStatus = params[0] || ''
		} else if (command === 'STRTY') {
			if (state.streamType && state.streamType !== params[0]) state.streamStatus = ''
			state.streamType = params[0] || ''
		} else if (command === 'STRSTB') {
			state.streamReadyStatus = params[0] || ''
		} else if (command === 'STRTM') {
			state.streamTime = params[0] || ''
		} else if (command === 'PBTY') {
			// QVPS and QSRTIST are only valid in their respective input modes.
			state.playerType = params[0]
			if (state.playerType !== 'V.PLAYER') {
				state.videoPlayerStatus = ''
				state.videoPlayerReadyStatus = ''
			}
			if (state.playerType !== 'SRT') {
				state.srtInStatus = ''
				state.srtInReadyStatus = ''
			}
			if (state.playerType === 'V.PLAYER') this.sendRawCommands(['QVPS;', 'VPSTB;'])
			if (state.playerType === 'SRT') this.sendRawCommands(['QSRTIST;', 'SRTISTB;'])
		} else if (command === 'VPS' && state.playerType !== 'SRT') {
			state.videoPlayerStatus = params[0] || ''
		} else if (command === 'VPSTB' && state.playerType !== 'SRT') {
			state.videoPlayerReadyStatus = params[0] || ''
		} else if (command === 'SRTIST' && state.playerType !== 'V.PLAYER') {
			state.srtInStatus = params[0] || ''
		} else if (command === 'SRTISTB' && state.playerType !== 'V.PLAYER') {
			state.srtInReadyStatus = params[0] || ''
		} else if (command === 'SPLV') {
			state.audioMeters = params
		} else if (command === 'IAM') {
			state.audioMute = state.audioMute || {}
			state.audioMute[params[0]] = params[1] === 'ON'
		} else if (command === 'OAM') {
			state.outputMute = state.outputMute || {}
			state.outputMute[params[0]] = params[1] === 'ON'
		} else if (command === 'DTH') {
			const address = String(params[0] || '').toUpperCase()
			const value = String(params[1] || '').toUpperCase()
			const memoryNameAddress = /^60([0-1][0-9A-F])(0[0-7])$/.exec(address)
			if (memoryNameAddress && /^[0-9A-F]+$/.test(value)) {
				const memoryIndex = parseInt(memoryNameAddress[1], 16)
				const characterIndex = parseInt(memoryNameAddress[2], 16)
				state.memoryNames = state.memoryNames || Array(this.CHOICES_MEMORY.length).fill('')
				state.memoryNameBytes = state.memoryNameBytes || Array(this.CHOICES_MEMORY.length).fill('        ')
				let nameBytes = state.memoryNameBytes[memoryIndex] || '        '
				if (characterIndex === 0 && value.length === 16) {
					nameBytes = Buffer.from(value, 'hex').toString('latin1')
				} else if (value.length === 2) {
					const characters = [...nameBytes.padEnd(8, ' ').slice(0, 8)]
					characters[characterIndex] = String.fromCharCode(parseInt(value, 16))
					nameBytes = characters.join('')
				}
				state.memoryNameBytes[memoryIndex] = nameBytes
				state.memoryNames[memoryIndex] = nameBytes.replace(/\0/g, '').trimEnd()
			} else if (address === '0A0003' && /^[0-9A-F]{2}$/.test(value)) {
				const loadedMemory = parseInt(value, 16)
				if (loadedMemory !== 0x7f && loadedMemory >= this.CHOICES_MEMORY.length) return
				state.loadedMemory = loadedMemory === 0x7f ? 'Last Memory' : loadedMemory + 1
				state.loadedMemoryIndex = loadedMemory === 0x7f ? null : loadedMemory
			}
		}
	},
}
