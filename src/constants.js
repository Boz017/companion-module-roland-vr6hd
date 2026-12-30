module.exports = {
	MODEL: 'VR-6HD',
	VERSION: '',
	TALLYDATA: [
		...Array.from({ length: 6 }, (_, i) => ({ id: i, label: `VIDEO ${i + 1}`, shortlabel: `video${i + 1}`, status: 0 })),
		...Array.from({ length: 16 }, (_, i) => ({ id: i + 6, label: `STILL ${i + 1}`, shortlabel: `still${i + 1}`, status: 0 })),
		{ id: 22, label: 'VIDEO PLAYER / SRT', shortlabel: 'videoplayer', status: 0 },
		...Array.from({ length: 6 }, (_, i) => ({ id: i + 23, label: `INPUT ${i + 1}`, shortlabel: `input${i + 1}`, status: 0 })),
	],

	CHOICES_INPUTS: Array.from({ length: 6 }, (_, i) => ({ id: i, label: `Input ${i + 1}` })),

	// Stable legacy ids are translated to the VR-6HD's actual DTH parameter values.
	CHOICES_INPUTSASSIGN: [
		...Array.from({ length: 6 }, (_, i) => ({ id: i, label: `HDMI ${i + 1}` })),
		...Array.from({ length: 16 }, (_, i) => ({ id: i + 12, label: `Still ${i + 1}` })),
		{ id: 28, label: 'Video Player' },
		{ id: 'NA', label: 'N/A' },
	],

	CHOICES_INPUTSAUXASSIGN: [
		...Array.from({ length: 6 }, (_, i) => ({ id: i, label: `VIDEO ${i + 1}` })),
		...Array.from({ length: 16 }, (_, i) => ({ id: i + 12, label: `Still ${i + 1}` })),
		{ id: 28, label: 'Video Player' },
		...Array.from({ length: 6 }, (_, i) => ({ id: i + 29, label: `Input ${i + 1}` })),
	],

	CHOICES_OUTPUTS: [
		{ id: 8, label: 'HDMI Output 1' },
		{ id: 9, label: 'HDMI Output 2' },
		{ id: 10, label: 'HDMI Output 3' },
		{ id: 14, label: 'USB Output' },
		{ id: 15, label: 'Stream/Record' },
		{ id: 16, label: 'LCD Monitor' },
	],

	CHOICES_OUTPUTSASSIGN: [
		{ id: 0, label: 'Program' },
		{ id: 1, label: 'Sub Program' },
		{ id: 2, label: 'Preview' },
		{ id: 3, label: 'AUX 1' },
		{ id: 4, label: 'Multi-View' },
		{ id: 6, label: 'Still-View' },
	],

	CHOICES_PINPDSK: [
		{ id: 18, label: 'Key 1' },
		{ id: 19, label: 'Key 2' },
		{ id: 22, label: 'DSK 1' },
	],

	CHOICES_TRANSITION_TYPES: [
		{ id: 0, label: 'Mix' },
		{ id: 1, label: 'Wipe' },
		{ id: 2, label: 'Split' },
	],

	CHOICES_MIX_TYPES: [
		{ id: 0, label: 'Mix' },
		{ id: 1, label: 'Fam' },
		{ id: 2, label: 'Nam' },
	],

	CHOICES_WIPE_TYPES: [
		{ id: 0, label: 'Horizontal' },
		{ id: 1, label: 'Vertical' },
		{ id: 2, label: 'Upper Left' },
		{ id: 3, label: 'Upper Right' },
		{ id: 4, label: 'Lower Left' },
		{ id: 5, label: 'Lower Right' },
		{ id: 6, label: 'H-Center' },
		{ id: 7, label: 'V-Center' },
	],

	CHOICES_WIPE_DIRECTIONS: [
		{ id: 0, label: 'Normal' },
		{ id: 1, label: 'Reverse' },
		{ id: 2, label: 'Round Trip' },
	],

	CHOICES_PINP_KEYS: [
		{ id: 21, label: 'Key 1' },
		{ id: 22, label: 'Key 2' },
	],

	CHOICES_PINP_KEYS_INPUTSASSIGN: [
		...Array.from({ length: 6 }, (_, i) => ({ id: i, label: `VIDEO ${i + 1}` })),
		...Array.from({ length: 16 }, (_, i) => ({ id: i + 12, label: `Still ${i + 1}` })),
		{ id: 28, label: 'Video Player' },
		...Array.from({ length: 6 }, (_, i) => ({ id: i + 29, label: `Input ${i + 1}` })),
	],

	// The basic LAN protocol takes named channels (for example, PGM:HDMI1;).
	CHOICES_VIDEO_SOURCES: [
		...Array.from({ length: 6 }, (_, i) => ({ id: `HDMI${i + 1}`, label: `VIDEO ${i + 1}` })),
		...Array.from({ length: 16 }, (_, i) => ({ id: `STILL${i + 1}`, label: `Still ${i + 1}` })),
		{ id: 'V.PLAYER', label: 'Video Player' },
		{ id: 'SRT', label: 'SRT' },
		...Array.from({ length: 6 }, (_, i) => ({ id: `INPUT${i + 1}`, label: `Input Channel ${i + 1}` })),
	],

	CHOICES_AUDIO_INPUTS: [
		...Array.from({ length: 6 }, (_, i) => ({ id: `XLR${i + 1}`, label: `Audio In ${i + 1} (XLR)` })),
		{ id: 'RCA1', label: 'RCA In' },
		{ id: 'USB', label: 'USB In' },
		{ id: 'BLUETOOTH', label: 'Bluetooth In' },
		{ id: 'A.PLAYER', label: 'Audio Player' },
		...Array.from({ length: 6 }, (_, i) => ({ id: `HDMI${i + 1}`, label: `VIDEO ${i + 1} Audio` })),
		{ id: 'V.PLAYER', label: 'Video Player Audio' },
		{ id: 'SRT', label: 'SRT Audio' },
	],

	CHOICES_AUDIO_OUTPUTS: [
		{ id: 'MAIN', label: 'Main' },
		{ id: 'AUX1', label: 'AUX 1' },
		{ id: 'AUX2', label: 'AUX 2' },
		{ id: 'USB', label: 'USB' },
		{ id: 'STREAM', label: 'Stream' },
		{ id: 'REC', label: 'Record' },
	],

	AUDIO_METER_NAMES: [
		...Array.from({ length: 6 }, (_, i) => ({ id: `XLR${i + 1}`, label: `Audio In ${i + 1} (XLR)` })),
		{ id: 'RCA1', label: 'RCA In' },
		{ id: 'USB', label: 'USB In' },
		{ id: 'BLUETOOTH', label: 'Bluetooth In' },
		{ id: 'A_PLAYER', label: 'Audio Player' },
		...Array.from({ length: 6 }, (_, i) => ({ id: `HDMI${i + 1}`, label: `VIDEO ${i + 1} Audio` })),
		{ id: 'V_PLAYER', label: 'Video Player' },
		{ id: 'OUT_MAIN', label: 'Main Output' },
		{ id: 'OUT_AUX1', label: 'AUX 1 Output' },
		{ id: 'OUT_AUX2', label: 'AUX 2 Output' },
		{ id: 'OUT_USB', label: 'USB Output' },
		{ id: 'OUT_STREAM', label: 'Stream Output' },
		{ id: 'OUT_MONITOR', label: 'Monitor Output' },
	],

	CHOICES_PINP_TYPES: [
		{ id: 0, label: 'PinP' },
		{ id: 1, label: 'Luminance-White Key' },
		{ id: 2, label: 'Luminance-Black Key' },
		{ id: 3, label: 'Chroma Key' },
	],

	CHOICES_DSK: [{ id: 31, label: 'DSK 1' }],
	CHOICES_DSK_TYPES: [
		{ id: 0, label: 'Luminance-White Key' },
		{ id: 1, label: 'Luminance-Black Key' },
		{ id: 2, label: 'Chroma Key' },
	],

	CHOICES_DSK_MODES: [
		{ id: 0, label: 'Self Key' },
		{ id: 1, label: 'Alpha Key' },
		{ id: 2, label: 'External Key' },
	],

	CHOICES_MEMORY: Array.from({ length: 32 }, (_, i) => ({ id: i, label: `Memory ${i + 1}` })),
}
