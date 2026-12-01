import type { Game, Result, Seat } from './index';

/** Small pits on each player's side, and the seeds each one starts with. */
export const MANCALA_PITS = 6;
export const MANCALA_SEEDS = 4;

/** Every hollow on the board: two rows of pits and two stores. */
export const MANCALA_HOLLOWS = (MANCALA_PITS + 1) * 2;
export const MANCALA_TOTAL = MANCALA_PITS * MANCALA_SEEDS * 2;

/**
 * A move is the number of the pit to pick up, in the numbering of `pits` below:
 * 0 to 5 for seat 0, and 7 to 12 for seat 1.
 */
export type MancalaMove = number;

export interface MancalaState {
	/**
	 * Seeds in each hollow, in the order they are sown (anticlockwise):
	 * seat 0's pits 0-5, seat 0's store 6, seat 1's pits 7-12, seat 1's store 13.
	 */
	readonly pits: readonly number[];
	/** Whose turn it is, or null once the game is over. */
	readonly turn: Seat | null;
}

/** The hollow that is a seat's store. */
export function storeOf(seat: Seat): number {
	return seat === 0 ? MANCALA_PITS : MANCALA_HOLLOWS - 1;
}

/** Who a hollow belongs to, whether it is a pit or a store. */
export function ownerOf(hollow: number): Seat {
	return hollow <= MANCALA_PITS ? 0 : 1;
}

/** A seat's six pits, in sowing order. */
export function pitsOf(seat: Seat): number[] {
	const first = seat === 0 ? 0 : MANCALA_PITS + 1;
	return Array.from({ length: MANCALA_PITS }, (_, i) => first + i);
}

/** The pit facing a pit across the board. */
export function oppositeOf(pit: number): number {
	return MANCALA_PITS * 2 - pit;
}

const isStore = (hollow: number) => hollow === storeOf(0) || hollow === storeOf(1);

/**
 * The hollows the seeds from a pit land in, one per seed, in order.
 * Seeds go round anticlockwise and skip the other player's store.
 */
export function sowPath(pits: readonly number[], pit: number): number[] {
	const skip = storeOf(ownerOf(pit) === 0 ? 1 : 0);
	const path: number[] = [];
	let at = pit;
	for (let seeds = pits[pit] ?? 0; seeds > 0; seeds--) {
		at = (at + 1) % MANCALA_HOLLOWS;
		if (at === skip) at = (at + 1) % MANCALA_HOLLOWS;
		path.push(at);
	}
	return path;
}

/**
 * The pit a move captures from, or null if it captures nothing. A capture
 * happens when the last seed lands in an empty pit on the mover's own side
 * and the pit facing it has seeds.
 */
export function captureOf(pits: readonly number[], pit: number): number | null {
	const path = sowPath(pits, pit);
	const end = path.at(-1);
	if (end === undefined || isStore(end) || ownerOf(end) !== ownerOf(pit)) return null;
	// The landing pit must have been empty before this seed. A lap of 13 seeds
	// ends in the pit it started from, which was emptied by picking it up.
	const before = end === pit ? 0 : pits[end]!;
	const earlier = path.filter((hollow) => hollow === end).length - 1;
	if (before + earlier !== 0) return null;
	const facing = oppositeOf(end);
	const sownThere = path.filter((hollow) => hollow === facing).length;
	return pits[facing]! + sownThere > 0 ? facing : null;
}

export const mancala: Game<MancalaState, MancalaMove> = {
	id: 'mancala',

	setup() {
		const pits = Array<number>(MANCALA_HOLLOWS).fill(MANCALA_SEEDS);
		pits[storeOf(0)] = 0;
		pits[storeOf(1)] = 0;
		return { pits, turn: 0 };
	},

	turn(state) {
		return state.turn;
	},

	legalMoves(state, seat) {
		if (state.turn !== seat) return [];
		return pitsOf(seat).filter((pit) => state.pits[pit]! > 0);
	},

	applyMove(state, seat, move) {
		if (state.turn !== seat) throw new Error('It is not this player’s turn.');
		if (!Number.isInteger(move) || !pitsOf(seat).includes(move) || state.pits[move]! <= 0) {
			throw new Error(`Pit ${move} is not a legal move.`);
		}

		const path = sowPath(state.pits, move);
		const captured = captureOf(state.pits, move);
		const store = storeOf(seat);
		const end = path.at(-1)!;

		const pits = state.pits.slice();
		pits[move] = 0;
		for (const hollow of path) pits[hollow]!++;

		// A capture takes the last seed and everything in the pit facing it.
		if (captured !== null) {
			pits[store]! += pits[end]! + pits[captured]!;
			pits[end] = 0;
			pits[captured] = 0;
		}

		// When either side runs out, the seeds left on the other side go to
		// that side's owner, and the game is over.
		const empty = (who: Seat) => pitsOf(who).every((pit) => pits[pit] === 0);
		if (empty(0) || empty(1)) {
			for (const who of [0, 1] as const) {
				for (const pit of pitsOf(who)) {
					pits[storeOf(who)]! += pits[pit]!;
					pits[pit] = 0;
				}
			}
			return { pits, turn: null };
		}

		// Ending in your own store earns another turn.
		return { pits, turn: end === store ? seat : seat === 0 ? 1 : 0 };
	},

	result(state): Result | null {
		if (state.turn !== null) return null;
		const a = state.pits[storeOf(0)]!;
		const b = state.pits[storeOf(1)]!;
		if (a === b) return { kind: 'draw' };
		return { kind: 'win', winner: a > b ? 0 : 1 };
	}
};
