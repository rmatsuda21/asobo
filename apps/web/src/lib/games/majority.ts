import {
	lineOwner,
	majority,
	MAJORITY_CENTRE,
	MAJORITY_LINES,
	type MajorityCell,
	type MajorityMove,
	type MajorityState
} from '@asobo/games';
import MajorityTable from '../MajorityTable.svelte';
import { sound } from '../sound.svelte.ts';
import type { GameUI } from './types.ts';

/** How long after a piece lands its line is circled. The board's CSS reads the same value. */
export const CLAIM_MS = 260;

/** The lines a move filled, by their place in MAJORITY_LINES, with who took each. */
export function filledBy(
	before: readonly MajorityCell[],
	after: readonly MajorityCell[]
): Map<number, 0 | 1 | 'tie'> {
	const filled = new Map<number, 0 | 1 | 'tie'>();
	MAJORITY_LINES.forEach((line, i) => {
		const owner = lineOwner(after, line);
		if (owner !== null && lineOwner(before, line) === null) filled.set(i, owner);
	});
	return filled;
}

const validCell = (cell: unknown) => cell === 0 || cell === 1 || cell === null;

export const majorityUI: GameUI<MajorityState, MajorityMove> = {
	rules: majority,
	name: 'majority',
	blurb: 'majorityBlurb',
	Table: MajorityTable,
	howTo: ['majorityHow1', 'majorityHow2', 'majorityHow3'],
	// Turns always alternate, so this is never used.
	repeatTurn: 'pass',

	restore(saved) {
		if (typeof saved !== 'object' || saved === null) return null;
		const { board, turn } = saved as Record<string, unknown>;
		if (!Array.isArray(board) || board.length !== 25 || !board.every(validCell)) return null;
		if (board[MAJORITY_CENTRE] !== null || !validCell(turn)) return null;
		return { board, turn: turn as MajorityState['turn'] };
	},

	// The piece lands, then a chime if the line it filled went to somebody.
	sounds(last, after, { finished }) {
		sound.place();
		const filled = filledBy(last.before.board, after.board);
		if ([...filled.values()].some((owner) => owner !== 'tie')) sound.chime(CLAIM_MS / 1000);
		if (finished) sound.finish((CLAIM_MS + 500) / 1000);
	}
};
