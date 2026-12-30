// Roland VR-6HD

const { InstanceBase, InstanceStatus, runEntrypoint } = require('@companion-module/base')
const UpgradeScripts = require('./src/upgrades')

const config = require('./src/config')
const actions = require('./src/actions')
const feedbacks = require('./src/feedbacks')
const variables = require('./src/variables')
const presets = require('./src/presets')

const constants = require('./src/constants')
const utils = require('./src/utils')

class vr6hdInstance extends InstanceBase {
	constructor(internal) {
		super(internal)

		// Assign the methods from the listed files to this class
		Object.assign(this, {
			...config,
			...actions,
			...feedbacks,
			...variables,
			...presets,
			...constants,
			...utils
		})

		this.state = {}
	}

	async destroy() {
		this.stopPolling()
		this._authenticated = false
		this.socket?.destroy()
		this.socket = undefined
	}

	async init(config) {
		await this.configUpdated(config)
	}

	async configUpdated(config) {
		this.updateStatus(InstanceStatus.Connecting)
		this.config = config
		this.initFeedbacks()
		this.initVariables()
		this.initPresets()

		this.init_tcp()
	}
}

runEntrypoint(vr6hdInstance, UpgradeScripts)
