import {
	captureOf,
	mancala,
	MANCALA_HOLLOWS,
	MANCALA_TOTAL,
	sowPath,
	type MancalaMove,
	type MancalaState
} from '@asobo/games';
import MancalaTable from '../MancalaTable.svelte';
import { sound } from '../sound.svelte.ts';
import type { GameUI } from './types.ts';

/** Milliseconds between one seed dropping and the next. */
export const SOW_STEP_MS = 130;

/** How long a move takes to play out on the board, in milliseconds. */
export function sowTime(before: MancalaState, move: MancalaMove): number {
	return sowPath(before.pits, move).length * SOW_STEP_MS;
}

const isCount = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0;

export const mancalaUI: GameUI<MancalaState, MancalaMove> = {
	rules: mancala,
	name: 'mancala',
	blurb: 'mancalaBlurb',
	Table: MancalaTable,
	howTo: ['mancalaHow1', 'mancalaHow2', 'mancalaHow3', 'mancalaHow4'],
	// Ending in your own store earns another go; nobody ever has to pass.
	repeatTurn: { anyone: 'storeAgain', you: 'youStoreAgain', friend: 'friendStoreAgain' },

	restore(saved) {
		if (typeof saved !== 'object' || saved === null) return null;
		const { pits, turn } = saved as Record<string, unknown>;
		if (!Array.isArray(pits) || pits.length !== MANCALA_HOLLOWS || !pits.every(isCount)) return null;
		if (pits.reduce((sum: number, seeds: number) => sum + seeds, 0) !== MANCALA_TOTAL) return null;
		if (!(turn === 0 || turn === 1 || turn === null)) return null;
		return { pits, turn };
	},

	// A tap for each seed as it drops, then a chime for a capture or another turn.
	sounds(last, after, { finished }) {
		const seeds = sowPath(last.before.pits, last.move).length;
		for (let i = 0; i < seeds; i++) sound.seed((i * SOW_STEP_MS) / 1000, i);
		const end = sowTime(last.before, last.move) / 1000;
		const captured = captureOf(last.before.pits, last.move) !== null;
		if (finished) sound.finish(end + 0.15);
		else if (captured || after.turn === last.by) sound.chime(end);
	}
};
