import type { Game, Result, Seat } from './index';

/** Squares are numbered 0 to 8, left to right and top to bottom. */
export type ThreeMove = number;
export type ThreeCell = Seat | null;

export interface ThreeState {
	/**
	 * The squares each player's pieces are on, oldest first. Nobody ever has
	 * more than three: placing a fourth moves the oldest one instead.
	 */
	readonly pieces: readonly [readonly number[], readonly number[]];
	/** Whose turn it is, or null once someone has three in a row. */
	readonly turn: Seat | null;
}

export const THREE_SIZE = 3;
/** How many pieces each player has. */
export const THREE_PIECES = 3;

const LINES = [
	[0, 1, 2],
	[3, 4, 5],
	[6, 7, 8],
	[0, 3, 6],
	[1, 4, 7],
	[2, 5, 8],
	[0, 4, 8],
	[2, 4, 6]
] as const;

/** The board as nine squares, worked out from where the pieces are. */
export function threeBoard(state: ThreeState): ThreeCell[] {
	const board: ThreeCell[] = Array(THREE_SIZE * THREE_SIZE).fill(null);
	for (const seat of [0, 1] as const) {
		for (const square of state.pieces[seat]) board[square] = seat;
	}
	return board;
}

/** The piece that will move when this player next plays, or null if they still have one in hand. */
export function nextToMove(state: ThreeState, seat: Seat): number | null {
	const mine = state.pieces[seat];
	return mine.length === THREE_PIECES ? mine[0]! : null;
}

/** Who has three in a row, if anybody. */
export function threeWinner(state: ThreeState): Seat | null {
	for (const seat of [0, 1] as const) {
		const mine = state.pieces[seat];
		if (LINES.some((line) => line.every((square) => mine.includes(square)))) return seat;
	}
	return null;
}

/** A piece may go on any empty square. The square a player's oldest piece is leaving is not empty yet. */
function playable(state: ThreeState, square: number): boolean {
	return (
		Number.isInteger(square) &&
		square >= 0 &&
		square < THREE_SIZE * THREE_SIZE &&
		!state.pieces[0].includes(square) &&
		!state.pieces[1].includes(square)
	);
}

export const three: Game<ThreeState, ThreeMove> = {
	id: 'three',

	setup() {
		return { pieces: [[], []], turn: 0 };
	},

	turn(state) {
		return state.turn;
	},

	legalMoves(state, seat) {
		if (state.turn !== seat) return [];
		const moves: ThreeMove[] = [];
		for (let square = 0; square < THREE_SIZE * THREE_SIZE; square++) {
			if (playable(state, square)) moves.push(square);
		}
		return moves;
	},

	applyMove(state, seat, move) {
		if (state.turn !== seat) throw new Error('It is not this player’s turn.');
		if (!playable(state, move)) throw new Error(`Square ${move} is not a legal move.`);

		// With three already down, the oldest piece is the one that gets played.
		const mine = [...state.pieces[seat], move].slice(-THREE_PIECES);
		const pieces: ThreeState['pieces'] = seat === 0 ? [mine, state.pieces[1]] : [state.pieces[0], mine];
		const next: ThreeState = { pieces, turn: seat === 0 ? 1 : 0 };
		return threeWinner(next) === null ? next : { pieces, turn: null };
	},

	// There are no draws: the board never fills, so play goes on until someone lines up three.
	result(state): Result | null {
		if (state.turn !== null) return null;
		const winner = threeWinner(state);
		return winner === null ? { kind: 'draw' } : { kind: 'win', winner };
	}
};
