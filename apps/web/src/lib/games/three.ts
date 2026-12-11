import { three, THREE_PIECES, type ThreeMove, type ThreeState } from '@asobo/games';
import ThreeTable from '../ThreeTable.svelte';
import { sound } from '../sound.svelte.ts';
import type { GameUI } from './types.ts';

/** How long a piece takes to hop from its old square to its new one. The board's CSS reads the same value. */
export const HOP_MS = 420;
/** How long a piece from the hand takes to land. */
export const LAND_MS = 340;

/** The square a move took its piece from, or null if the piece came from the player's hand. */
export function movedFrom(before: ThreeState, by: 0 | 1): number | null {
	const mine = before.pieces[by];
	return mine.length === THREE_PIECES ? mine[0]! : null;
}

function validPieces(pieces: unknown): pieces is number[] {
	return (
		Array.isArray(pieces) &&
		pieces.length <= THREE_PIECES &&
		pieces.every((square) => Number.isInteger(square) && square >= 0 && square < 9)
	);
}

export const threeUI: GameUI<ThreeState, ThreeMove> = {
	rules: three,
	name: 'three',
	blurb: 'threeBlurb',
	Table: ThreeTable,
	howTo: ['threeHow1', 'threeHow2', 'threeHow3'],
	// Turns always alternate, so this is never used.
	repeatTurn: 'pass',

	restore(saved) {
		if (typeof saved !== 'object' || saved === null) return null;
		const { pieces, turn } = saved as Record<string, unknown>;
		if (!Array.isArray(pieces) || pieces.length !== 2) return null;
		const [a, b] = pieces as unknown[];
		if (!validPieces(a) || !validPieces(b)) return null;
		if (new Set([...a, ...b]).size !== a.length + b.length) return null;
		if (turn !== 0 && turn !== 1 && turn !== null) return null;
		return { pieces: [a, b], turn };
	},

	// The "pon" plays when the piece comes down, which is later if it had to hop across.
	sounds(last, _after, { finished }) {
		const landed = movedFrom(last.before, last.by) === null ? 0 : HOP_MS * 0.75;
		sound.place(landed / 1000);
		if (finished) sound.finish((landed + 350) / 1000);
	}
};
