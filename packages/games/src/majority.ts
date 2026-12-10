import type { Game, Result, Seat } from './index';

/** Squares are numbered 0 to 24, left to right and top to bottom. */
export type MajorityMove = number;
export type MajorityCell = Seat | null;

export interface MajorityState {
	/** 25 squares. The centre one belongs to nobody and always stays null. */
	readonly board: readonly MajorityCell[];
	/** Whose turn it is, or null once someone has claimed enough lines. */
	readonly turn: Seat | null;
}

export const MAJORITY_SIZE = 5;
/** The centre square, which nobody can play on. */
export const MAJORITY_CENTRE = 12;
/** Claiming this many lines wins the match. */
export const MAJORITY_TARGET = 4;

const at = (row: number, col: number) => row * MAJORITY_SIZE + col;
const span = [0, 1, 2, 3, 4];

/**
 * The twelve lines: rows from the top, columns from the left, then the two
 * diagonals (down-right, then down-left). Each lists the squares that can be
 * played, so the four lines through the centre have four squares, not five.
 */
export const MAJORITY_LINES: readonly (readonly number[])[] = [
	...span.map((row) => span.map((col) => at(row, col))),
	...span.map((col) => span.map((row) => at(row, col))),
	span.map((i) => at(i, i)),
	span.map((i) => at(i, MAJORITY_SIZE - 1 - i))
].map((line) => line.filter((square) => square !== MAJORITY_CENTRE));

/**
 * Who holds a line: the player with more pieces in it once it is full, 'tie'
 * if it filled with equal numbers, or null while it still has an empty square.
 */
export function lineOwner(
	board: readonly MajorityCell[],
	line: readonly number[]
): Seat | 'tie' | null {
	let lead = 0;
	for (const square of line) {
		const cell = board[square];
		if (cell !== 0 && cell !== 1) return null;
		lead += cell === 0 ? 1 : -1;
	}
	return lead === 0 ? 'tie' : lead > 0 ? 0 : 1;
}

/** Lines claimed by seat 0 and seat 1. */
export function lineCount(board: readonly MajorityCell[]): [number, number] {
	const claimed: [number, number] = [0, 0];
	for (const line of MAJORITY_LINES) {
		const owner = lineOwner(board, line);
		if (owner === 0 || owner === 1) claimed[owner]++;
	}
	return claimed;
}

const playable = (board: readonly MajorityCell[], square: number) =>
	Number.isInteger(square) &&
	square >= 0 &&
	square < MAJORITY_SIZE * MAJORITY_SIZE &&
	square !== MAJORITY_CENTRE &&
	board[square] === null;

export const majority: Game<MajorityState, MajorityMove> = {
	id: 'majority',

	setup() {
		return { board: Array(MAJORITY_SIZE * MAJORITY_SIZE).fill(null), turn: 0 };
	},

	turn(state) {
		return state.turn;
	},

	legalMoves(state, seat) {
		if (state.turn !== seat) return [];
		return state.board.flatMap((_, square) => (playable(state.board, square) ? [square] : []));
	},

	applyMove(state, seat, move) {
		if (state.turn !== seat) throw new Error('It is not this player’s turn.');
		if (!playable(state.board, move)) throw new Error(`Square ${move} is not a legal move.`);

		const board = state.board.slice();
		board[move] = seat;

		// A full board always leaves someone on the target, but check it anyway.
		const full = board.every((cell, square) => cell !== null || square === MAJORITY_CENTRE);
		const over = full || Math.max(...lineCount(board)) >= MAJORITY_TARGET;
		return { board, turn: over ? null : seat === 0 ? 1 : 0 };
	},

	// One piece can fill a line for each player at once, so both may reach the target together.
	result(state): Result | null {
		if (state.turn !== null) return null;
		const [a, b] = lineCount(state.board);
		if (a === b) return { kind: 'draw' };
		return { kind: 'win', winner: a > b ? 0 : 1 };
	}
};
