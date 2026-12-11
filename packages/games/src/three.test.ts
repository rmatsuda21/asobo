import { describe, expect, it } from 'vitest';
import { nextToMove, three, threeBoard, threeWinner, type ThreeState } from './three';
import type { Seat } from './index';

/** Plays a list of squares in turn from the starting position. */
function play(squares: number[], from: ThreeState = three.setup()): ThreeState {
	let state = from;
	for (const square of squares) state = three.applyMove(state, state.turn as Seat, square);
	return state;
}

/** A small repeatable random number generator, so the playout test never flakes. */
function random(seed: number): () => number {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) % 4294967296;
		return s / 4294967296;
	};
}

describe('moving tic-tac-toe', () => {
	it('starts empty with seat 0 to move', () => {
		const state = three.setup();
		expect(three.legalMoves(state, 0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
		expect(three.legalMoves(state, 1)).toEqual([]);
		expect(three.result(state)).toBeNull();
	});

	it('places a piece and hands over the turn', () => {
		const state = play([4]);
		expect(state.pieces).toEqual([[4], []]);
		expect(threeBoard(state)[4]).toBe(0);
		expect(state.turn).toBe(1);
	});

	it('does not change the state it was given', () => {
		const state = three.setup();
		three.applyMove(state, 0, 4);
		expect(state.pieces).toEqual([[], []]);
	});

	it('rejects taken squares, squares off the board and moves out of turn', () => {
		const state = play([4]);
		expect(() => three.applyMove(state, 1, 4)).toThrow();
		expect(() => three.applyMove(state, 1, 9)).toThrow();
		expect(() => three.applyMove(state, 1, -1)).toThrow();
		expect(() => three.applyMove(state, 1, 0.5)).toThrow();
		expect(() => three.applyMove(state, 0, 0)).toThrow();
	});

	it('has no piece due to move until a player has all three down', () => {
		const state = play([0, 1, 4, 8]);
		expect(nextToMove(state, 0)).toBeNull();
		expect(nextToMove(play([5], state), 0)).toBe(0);
	});

	it('moves the oldest piece when a player places a fourth', () => {
		// Seat 0 has 0, 4 and 5 down; seat 1 has 1, 8 and 3.
		const before = play([0, 1, 4, 8, 5, 3]);
		expect(before.pieces).toEqual([
			[0, 4, 5],
			[1, 8, 3]
		]);

		const after = three.applyMove(before, 0, 7);
		expect(after.pieces[0]).toEqual([4, 5, 7]);
		expect(threeBoard(after)[0]).toBeNull();
		expect(nextToMove(after, 0)).toBe(4);
		expect(after.pieces[1]).toEqual([1, 8, 3]);
	});

	it('does not let a player put a piece back on the square their oldest one is leaving', () => {
		const before = play([0, 1, 4, 8, 5, 3]);
		expect(three.legalMoves(before, 0)).toEqual([2, 6, 7]);
		expect(() => three.applyMove(before, 0, 0)).toThrow();
	});

	it('ends when a player lines up three', () => {
		const state = play([0, 3, 1, 4, 2]);
		expect(state.turn).toBeNull();
		expect(threeWinner(state)).toBe(0);
		expect(three.legalMoves(state, 0)).toEqual([]);
		expect(three.legalMoves(state, 1)).toEqual([]);
		expect(three.result(state)).toEqual({ kind: 'win', winner: 0 });
	});

	it('does not count a piece that has moved away towards a line', () => {
		// Seat 0 holds 0, 1 and 5. Playing 2 would make the top row, but 0 is the piece that moves.
		const before = play([0, 3, 1, 4, 5, 8]);
		expect(before.turn).toBe(0);
		const after = three.applyMove(before, 0, 2);
		expect(after.pieces[0]).toEqual([1, 5, 2]);
		expect(threeWinner(after)).toBeNull();
		expect(after.turn).toBe(1);
	});

	it('can be won with a piece that has moved', () => {
		// Seat 0 holds 0, 4 and 2, then moves the 0 down to 6 to finish the diagonal 2-4-6.
		const before = play([0, 1, 4, 8, 2, 3]);
		const after = three.applyMove(before, 0, 6);
		expect(after.pieces[0]).toEqual([4, 2, 6]);
		expect(three.result(after)).toEqual({ kind: 'win', winner: 0 });
	});

	it('never leaves a player with more than three pieces, however long the game runs', () => {
		const pick = random(11);
		for (let game = 0; game < 200; game++) {
			let state = three.setup();
			for (let moves = 0; moves < 400 && state.turn !== null; moves++) {
				const seat: Seat = state.turn;
				const legal = three.legalMoves(state, seat);
				expect(legal.length).toBeGreaterThan(0);
				state = three.applyMove(state, seat, legal[Math.floor(pick() * legal.length)]!);
				expect(state.pieces[0].length).toBeLessThanOrEqual(3);
				expect(state.pieces[1].length).toBeLessThanOrEqual(3);
				expect(new Set([...state.pieces[0], ...state.pieces[1]]).size).toBe(
					state.pieces[0].length + state.pieces[1].length
				);
			}
			if (state.turn === null) expect(three.result(state)?.kind).toBe('win');
		}
	});
});
