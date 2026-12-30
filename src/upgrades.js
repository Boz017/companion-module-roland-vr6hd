const constants = require('./constants')
const { findChoice, sourceName } = require('./utils')

// Keep the original script in slot 0. Companion stores the last applied
// upgrade index in each connection and action, not the module version.
module.exports = [
	function () {
		return { updatedConfig: null, updatedActions: [], updatedFeedbacks: [] }
	},
	function (context, props) {
		const updatedActions = {}
		const supported = {
			input_assign: { input: constants.CHOICES_INPUTS, assign: constants.CHOICES_INPUTSASSIGN },
			output_assign: { output: constants.CHOICES_OUTPUTS, assign: constants.CHOICES_OUTPUTSASSIGN },
			aux_assign: { assign: constants.CHOICES_INPUTSAUXASSIGN },
			pnpkey_enable: { pinp: constants.CHOICES_PINPDSK, enable: [{ id: 0 }, { id: 1 }] },
			set_transition_type: { type: constants.CHOICES_TRANSITION_TYPES },
			set_mix_type: { type: constants.CHOICES_MIX_TYPES },
			set_wipe_type: { type: constants.CHOICES_WIPE_TYPES },
			set_wipe_direction: { direction: constants.CHOICES_WIPE_DIRECTIONS },
			set_pinp_source: { pinp: constants.CHOICES_PINP_KEYS, assign: constants.CHOICES_PINP_KEYS_INPUTSASSIGN },
			set_pinp_type: { pinp: constants.CHOICES_PINP_KEYS, key: constants.CHOICES_PINP_TYPES },
			set_dsk_key_source: { dsk: constants.CHOICES_DSK, assign: constants.CHOICES_PINP_KEYS_INPUTSASSIGN },
			set_dsk_fill_source: { dsk: constants.CHOICES_DSK, assign: constants.CHOICES_PINP_KEYS_INPUTSASSIGN },
			set_dsk_type: { dsk: constants.CHOICES_DSK, key: constants.CHOICES_DSK_TYPES },
			load_memory_trigger: { memory: constants.CHOICES_MEMORY },
			save_memory_trigger: { memory: constants.CHOICES_MEMORY },
			initialize_memory_trigger: { memory: constants.CHOICES_MEMORY },
		}
		for (const action of props.actions) {
			const options = { ...action.options }
			let valid = typeof action.actionId === 'string' && !action.actionId.startsWith('camera_control_')
			if (['select_pgm', 'select_pvw'].includes(action.actionId)) {
				const source = sourceName.call(constants, options.input)
				if (source) options.input = source
				else valid = false
			}
			for (const [key, choices] of Object.entries(supported[action.actionId] || {})) {
				const choice = findChoice(choices, options[key])
				if (!choice) valid = false
				else options[key] = choice.id
			}
			if (action.actionId === 'pnpkey_enable') {
				if (options.bus == null) options.bus = 'program'
				if (!['program', 'preview'].includes(options.bus)) valid = false
			}

			// Never translate an unsupported source, output, layer or switch
			// into a different live operation. Retain the original selection
			// for the operator to review and replace.
			if (!valid) {
				updatedActions[action.id] = {
					...action,
					actionId: 'legacy_unsupported',
					options: { detail: action.actionId + ': ' + JSON.stringify(action.options) },
				}
			} else if (JSON.stringify(options) !== JSON.stringify(action.options)) {
				updatedActions[action.id] = { ...action, options }
			}
		}

		// base 1.0.0's runThroughUpgradeScripts looks up each return entry by
		// its object key (action.id), despite the array in its declaration.
		// Return the id-keyed record expected by the locked runtime.
		return {
			updatedConfig: props.config && props.config.poll_interval === undefined
				? { ...props.config, poll_interval: 1000 } : null,
			updatedActions,
			updatedFeedbacks: {},
		}
	},
]
