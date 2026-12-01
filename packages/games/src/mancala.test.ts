import { describe, expect, it } from 'vitest';
import type { Seat } from './index';
import {
	captureOf,
	mancala,
	MANCALA_TOTAL,
	oppositeOf,
	ownerOf,
	pitsOf,
	sowPath,
	storeOf,
	type MancalaState
} from './mancala';

/** Plays a list of pits in turn from the starting position. */
function play(moves: number[], from: MancalaState = mancala.setup()): MancalaState {
	let state = from;
	for (const move of moves) state = mancala.applyMove(state, state.turn as Seat, move);
	return state;
}

/** A position written as seat 0's pits, its store, seat 1's pits, its store. */
function position(
	near: number[],
	nearStore: number,
	far: number[],
	farStore: number,
	turn: Seat | null = 0
): MancalaState {
	return { pits: [...near, nearStore, ...far, farStore], turn };
}

const total = (state: MancalaState) => state.pits.reduce((sum, seeds) => sum + seeds, 0);

describe('mancala', () => {
	it('starts with four seeds in every pit, empty stores and seat 0 to move', () => {
		const state = mancala.setup();
		expect(state.pits).toEqual([4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
		expect(total(state)).toBe(MANCALA_TOTAL);
		expect(mancala.legalMoves(state, 0)).toEqual([0, 1, 2, 3, 4, 5]);
		expect(mancala.legalMoves(state, 1)).toEqual([]);
	});

	it('knows the layout of the board', () => {
		expect(storeOf(0)).toBe(6);
		expect(storeOf(1)).toBe(13);
		expect(pitsOf(1)).toEqual([7, 8, 9, 10, 11, 12]);
		expect(ownerOf(5)).toBe(0);
		expect(ownerOf(6)).toBe(0);
		expect(ownerOf(7)).toBe(1);
		expect(oppositeOf(0)).toBe(12);
		expect(oppositeOf(5)).toBe(7);
		expect(oppositeOf(9)).toBe(3);
	});

	it('sows one seed into each following hollow and passes the turn', () => {
		const state = play([0]);
		expect(state.pits).toEqual([0, 5, 5, 5, 5, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
		expect(state.turn).toBe(1);
	});

	it('gives another turn when the last seed lands in the mover’s store', () => {
		const state = play([2]);
		expect(state.pits).toEqual([4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0]);
		expect(state.turn).toBe(0);
	});

	it('sows into the mover’s store and on round to the other side', () => {
		const state = play([5]);
		expect(state.pits).toEqual([4, 4, 4, 4, 4, 0, 1, 5, 5, 5, 4, 4, 4, 0]);
		expect(state.turn).toBe(1);
	});

	it('skips the other player’s store', () => {
		const before = position([1, 1, 1, 1, 1, 10], 0, [1, 1, 1, 1, 1, 1], 0);
		expect(sowPath(before.pits, 5)).toEqual([6, 7, 8, 9, 10, 11, 12, 0, 1, 2]);
		const after = mancala.applyMove(before, 0, 5);
		expect(after.pits[13]).toBe(0);
		expect(after.pits[6]).toBe(1);

		const mirrored = position([1, 1, 1, 1, 1, 1], 0, [1, 1, 1, 1, 1, 10], 0, 1);
		expect(sowPath(mirrored.pits, 12)).toEqual([13, 0, 1, 2, 3, 4, 5, 7, 8, 9]);
	});

	it('captures when the last seed lands in an empty pit of the mover’s own', () => {
		const before = position([1, 0, 0, 0, 0, 3], 2, [2, 2, 2, 2, 5, 2], 1);
		expect(captureOf(before.pits, 0)).toBe(11);
		const after = mancala.applyMove(before, 0, 0);
		// The seed that landed in pit 1 and the five facing it go to the store.
		expect(after.pits).toEqual([0, 0, 0, 0, 0, 3, 8, 2, 2, 2, 2, 0, 2, 1]);
		expect(after.turn).toBe(1);
	});

	it('captures for seat 1 too', () => {
		const before = position([4, 4, 4, 4, 4, 4], 0, [1, 0, 3, 3, 3, 3], 0, 1);
		expect(captureOf(before.pits, 7)).toBe(4);
		const after = mancala.applyMove(before, 1, 7);
		expect(after.pits).toEqual([4, 4, 4, 4, 0, 4, 0, 0, 0, 3, 3, 3, 3, 5]);
		expect(after.turn).toBe(0);
	});

	it('does not capture when the facing pit is empty', () => {
		const before = position([1, 0, 0, 0, 0, 3], 0, [2, 2, 2, 2, 0, 2], 0);
		expect(captureOf(before.pits, 0)).toBeNull();
		const after = mancala.applyMove(before, 0, 0);
		expect(after.pits).toEqual([0, 1, 0, 0, 0, 3, 0, 2, 2, 2, 2, 0, 2, 0]);
	});

	it('does not capture when the last seed lands on the other side', () => {
		const before = position([4, 4, 4, 4, 4, 2], 0, [3, 0, 4, 4, 4, 4], 0);
		expect(captureOf(before.pits, 5)).toBeNull();
		expect(mancala.applyMove(before, 0, 5).pits[8]).toBe(0);
		expect(mancala.applyMove(before, 0, 5).pits[7]).toBe(4);
	});

	it('captures after a full lap that ends in the pit it started from', () => {
		const before = position([13, 1, 1, 1, 1, 1], 0, [1, 1, 1, 1, 1, 1], 0);
		expect(sowPath(before.pits, 0).at(-1)).toBe(0);
		expect(captureOf(before.pits, 0)).toBe(12);
		const after = mancala.applyMove(before, 0, 0);
		// One seed from the store pass, the last seed, and the two in pit 12.
		expect(after.pits[0]).toBe(0);
		expect(after.pits[12]).toBe(0);
		expect(after.pits[6]).toBe(4);
		expect(total(after)).toBe(total(before));
	});

	it('ends when the mover empties their side, and the other side keeps its seeds', () => {
		const before = position([0, 0, 0, 0, 0, 1], 20, [3, 0, 2, 0, 0, 1], 21);
		const after = mancala.applyMove(before, 0, 5);
		expect(after.pits).toEqual([0, 0, 0, 0, 0, 0, 21, 0, 0, 0, 0, 0, 0, 27]);
		expect(after.turn).toBeNull();
		expect(mancala.result(after)).toEqual({ kind: 'win', winner: 1 });
		expect(mancala.legalMoves(after, 0)).toEqual([]);
		expect(mancala.legalMoves(after, 1)).toEqual([]);
	});

	it('ends when a capture empties the other side', () => {
		const before = position([1, 0, 4, 4, 4, 4], 10, [0, 0, 0, 0, 6, 0], 15);
		const after = mancala.applyMove(before, 0, 0);
		expect(after.pits).toEqual([0, 0, 0, 0, 0, 0, 33, 0, 0, 0, 0, 0, 0, 15]);
		expect(mancala.result(after)).toEqual({ kind: 'win', winner: 0 });
	});

	it('reports a draw when the stores are level', () => {
		const before = position([0, 0, 0, 0, 0, 1], 23, [0, 0, 0, 0, 0, 1], 23);
		const after = mancala.applyMove(before, 0, 5);
		expect(after.pits[6]).toBe(24);
		expect(after.pits[13]).toBe(24);
		expect(mancala.result(after)).toEqual({ kind: 'draw' });
	});

	it('does not change the state it was given', () => {
		const state = mancala.setup();
		mancala.applyMove(state, 0, 0);
		expect(state.pits[0]).toBe(4);
	});

	it('rejects empty pits, stores, the other side, bad input and moves out of turn', () => {
		const state = play([0]);
		expect(() => mancala.applyMove(state, 0, 1)).toThrow();
		expect(() => mancala.applyMove(state, 1, 0)).toThrow();
		expect(() => mancala.applyMove(state, 1, 13)).toThrow();
		expect(() => mancala.applyMove(state, 1, 6)).toThrow();
		expect(() => mancala.applyMove(state, 1, 14)).toThrow();
		expect(() => mancala.applyMove(state, 1, -1)).toThrow();
		expect(() => mancala.applyMove(state, 1, 7.5)).toThrow();
		expect(() => mancala.applyMove(state, 1, '7' as unknown as number)).toThrow();
		const emptied = play([7], state);
		expect(emptied.turn).toBe(0);
		expect(() => mancala.applyMove(emptied, 0, 0)).toThrow();
	});

	it('always finishes with every seed in a store, however it is played', () => {
		// Play complete games, choosing among the legal moves in different ways.
		for (const pick of [0, 1, 2, 3, 5, 7]) {
			let state = mancala.setup();
			let moves = 0;
			while (state.turn !== null) {
				const legal = mancala.legalMoves(state, state.turn);
				expect(legal.length).toBeGreaterThan(0);
				expect(mancala.result(state)).toBeNull();
				state = mancala.applyMove(state, state.turn, legal[(moves * pick + pick) % legal.length]!);
				expect(total(state)).toBe(MANCALA_TOTAL);
				expect(state.pits.every((seeds) => seeds >= 0)).toBe(true);
				expect(++moves).toBeLessThan(1000);
			}
			expect(state.pits[6]! + state.pits[13]!).toBe(MANCALA_TOTAL);
			expect(mancala.result(state)).not.toBeNull();
		}
	});
});
