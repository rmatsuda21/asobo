import { describe, expect, it } from 'vitest';
import {
	lineCount,
	lineOwner,
	majority,
	MAJORITY_CENTRE,
	MAJORITY_LINES,
	MAJORITY_TARGET,
	type MajorityCell,
	type MajorityState
} from './majority';
import type { Seat } from './index';

/** Builds a board from five strings: x = seat 0, o = seat 1, anything else = empty. */
function board(rows: string[]): MajorityCell[] {
	return [...rows.join('')].map((c) => (c === 'x' ? 0 : c === 'o' ? 1 : null));
}

/** A small repeatable random number generator, so the playout test never flakes. */
function random(seed: number): () => number {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) % 4294967296;
		return s / 4294967296;
	};
}

describe('majority line', () => {
	it('starts empty with seat 0 to move, and nobody may play the centre', () => {
		const state = majority.setup();
		const moves = majority.legalMoves(state, 0);
		expect(moves).toHaveLength(24);
		expect(moves).not.toContain(MAJORITY_CENTRE);
		expect(majority.legalMoves(state, 1)).toEqual([]);
		expect(majority.result(state)).toBeNull();
	});

	it('has twelve lines, four of them shortened by the centre', () => {
		expect(MAJORITY_LINES).toHaveLength(12);
		expect(MAJORITY_LINES.filter((line) => line.length === 5)).toHaveLength(8);
		expect(MAJORITY_LINES.filter((line) => line.length === 4)).toHaveLength(4);
		expect(MAJORITY_LINES.flat()).not.toContain(MAJORITY_CENTRE);
		expect(MAJORITY_LINES[0]).toEqual([0, 1, 2, 3, 4]);
		expect(MAJORITY_LINES[5]).toEqual([0, 5, 10, 15, 20]);
		expect(MAJORITY_LINES[10]).toEqual([0, 6, 18, 24]);
		expect(MAJORITY_LINES[11]).toEqual([4, 8, 16, 20]);
	});

	it('places a piece and hands over the turn', () => {
		const next = majority.applyMove(majority.setup(), 0, 7);
		expect(next.board[7]).toBe(0);
		expect(next.turn).toBe(1);
	});

	it('does not change the state it was given', () => {
		const state = majority.setup();
		majority.applyMove(state, 0, 7);
		expect(state.board[7]).toBeNull();
	});

	it('rejects the centre, taken squares, squares off the board and moves out of turn', () => {
		const state = majority.applyMove(majority.setup(), 0, 7);
		expect(() => majority.applyMove(state, 1, MAJORITY_CENTRE)).toThrow();
		expect(() => majority.applyMove(state, 1, 7)).toThrow();
		expect(() => majority.applyMove(state, 1, 25)).toThrow();
		expect(() => majority.applyMove(state, 1, -1)).toThrow();
		expect(() => majority.applyMove(state, 1, 1.5)).toThrow();
		expect(() => majority.applyMove(state, 0, 8)).toThrow();
	});

	it('leaves a line open until every square in it is filled', () => {
		const b = board(['xxxx.', '.....', '..#..', '.....', '.....']);
		expect(lineOwner(b, MAJORITY_LINES[0]!)).toBeNull();
		expect(lineCount(b)).toEqual([0, 0]);
	});

	it('gives a full line to whoever has more pieces in it', () => {
		const b = board(['xoxox', 'oxoox', '..#..', '.....', '.....']);
		expect(lineOwner(b, MAJORITY_LINES[0]!)).toBe(0);
		expect(lineOwner(b, MAJORITY_LINES[1]!)).toBe(1);
		expect(lineCount(b)).toEqual([1, 1]);
	});

	it('gives a line through the centre to nobody when it fills two against two', () => {
		const tied = board(['.....', '.....', 'xo#ox', '.....', '.....']);
		expect(lineOwner(tied, MAJORITY_LINES[2]!)).toBe('tie');
		expect(lineCount(tied)).toEqual([0, 0]);

		const won = board(['.....', '.....', 'xx#ox', '.....', '.....']);
		expect(lineOwner(won, MAJORITY_LINES[2]!)).toBe(0);
	});

	it('lets a player fill a line that then goes to their opponent', () => {
		const before: MajorityState = { board: board(['ooxo.', '.....', '..#..', '.....', '.....']), turn: 0 };
		const after = majority.applyMove(before, 0, 4);
		expect(lineCount(after.board)).toEqual([0, 1]);
		expect(after.turn).toBe(1);
	});

	it('ends as soon as a player holds four lines, whoever placed the last piece', () => {
		const before: MajorityState = {
			board: board(['xxxoo', 'xxxoo', '..#..', 'xxoox', 'xxox.']),
			turn: 1
		};
		expect(lineCount(before.board)).toEqual([3, 0]);
		expect(majority.result(before)).toBeNull();

		const after = majority.applyMove(before, 1, 24);
		expect(lineCount(after.board)).toEqual([MAJORITY_TARGET, 0]);
		expect(after.turn).toBeNull();
		expect(majority.legalMoves(after, 0)).toEqual([]);
		expect(majority.legalMoves(after, 1)).toEqual([]);
		expect(majority.result(after)).toEqual({ kind: 'win', winner: 0 });
	});

	it('is a draw when one piece takes both players to four lines', () => {
		const before: MajorityState = {
			board: board(['xx.oo', 'xoxxo', 'xo#oo', 'xoxox', 'xxox.']),
			turn: 0
		};
		expect(lineCount(before.board)).toEqual([3, 3]);

		// The last square fills the bottom row for seat 0 and the right column for seat 1.
		const after = majority.applyMove(before, 0, 24);
		expect(lineCount(after.board)).toEqual([4, 4]);
		expect(after.turn).toBeNull();
		expect(majority.result(after)).toEqual({ kind: 'draw' });
	});

	it('always ends within 24 moves with someone on four lines', () => {
		const pick = random(7);
		for (let game = 0; game < 300; game++) {
			let state = majority.setup();
			let moves = 0;
			while (state.turn !== null) {
				const seat: Seat = state.turn;
				const legal = majority.legalMoves(state, seat);
				state = majority.applyMove(state, seat, legal[Math.floor(pick() * legal.length)]!);
				moves++;
			}
			expect(moves).toBeLessThanOrEqual(24);
			expect(Math.max(...lineCount(state.board))).toBeGreaterThanOrEqual(MAJORITY_TARGET);
			expect(majority.result(state)).not.toBeNull();
		}
	});
});
