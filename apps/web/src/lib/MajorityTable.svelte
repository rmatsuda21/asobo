<script lang="ts">
	import {
		lineCount,
		lineOwner,
		MAJORITY_CENTRE,
		MAJORITY_LINES,
		MAJORITY_SIZE,
		type MajorityCell,
		type MajorityMove,
		type MajorityState
	} from '@asobo/games';
	import Confetti from './Confetti.svelte';
	import { CLAIM_MS, filledBy } from './games/majority.ts';
	import type { TableProps } from './games/types.ts';
	import { i18n } from './i18n.svelte.ts';
	import PlayerChips from './PlayerChips.svelte';

	let {
		state: game,
		names,
		legal,
		last,
		winner,
		confetti,
		asleep,
		onplay
	}: TableProps<MajorityState, MajorityMove> = $props();

	const COLUMNS = 'ABCDE';
	const END = MAJORITY_SIZE - 1;
	const stoneNames = $derived([i18n.t.cocoa, i18n.t.cream] as const);
	const score = $derived(lineCount(game.board));
	const canPlay = $derived(new Set(legal));
	const placed = $derived(last?.move ?? null);

	/**
	 * Where each line runs, as the [row, column] of its two ends, in the same
	 * order as MAJORITY_LINES: rows, columns, then the two diagonals.
	 */
	const ENDS: [[number, number], [number, number]][] = [
		...Array.from({ length: MAJORITY_SIZE }, (_, i): [[number, number], [number, number]] => [
			[i, 0],
			[i, END]
		]),
		...Array.from({ length: MAJORITY_SIZE }, (_, i): [[number, number], [number, number]] => [
			[0, i],
			[END, i]
		]),
		[
			[0, 0],
			[END, END]
		],
		[
			[0, END],
			[END, 0]
		]
	];

	/**
	 * The board sits inside a ring of markers, two per line, one past each end.
	 * Everything is measured in squares: the ring is half a square wide, so
	 * square (row, column) is centred at (column + 1, row + 1).
	 */
	const lines = ENDS.map(([[r1, c1], [r2, c2]], index) => {
		const dr = Math.sign(r2 - r1);
		const dc = Math.sign(c2 - c1);
		const length = Math.hypot(r2 - r1, c2 - c1) + 0.92;
		const cx = (c1 + c2) / 2 + 1;
		const cy = (r1 + r2) / 2 + 1;
		return {
			index,
			markers: [
				{ row: r1 - dr + 2, column: c1 - dc + 2 },
				{ row: r2 + dr + 2, column: c2 + dc + 2 }
			],
			// A rounded outline drawn around the whole line.
			loop: {
				x: cx - length / 2,
				y: cy - 0.46,
				width: length,
				transform: `rotate(${(Math.atan2(dr, dc) * 180) / Math.PI} ${cx} ${cy})`
			}
		};
	});

	const owners = $derived(MAJORITY_LINES.map((line) => lineOwner(game.board, line)));
	/** The lines the last piece filled, so only those animate. */
	const fresh = $derived(
		last ? filledBy(last.before.board, game.board) : new Map<number, 0 | 1 | 'tie'>()
	);

	/** True once the last move has finished animating and the celebration can start. */
	let cheering = $state(false);

	$effect(() => {
		if (winner === null) {
			cheering = false;
			return;
		}
		const wait = placed === null ? 0 : CLAIM_MS + 520;
		const timer = setTimeout(() => (cheering = true), wait);
		return () => clearTimeout(timer);
	});

	const wins = (seat: 0 | 1 | 'tie' | null): seat is 0 | 1 =>
		(seat === 0 || seat === 1) && (winner === 'draw' || winner === seat);
	const cheers = (cell: MajorityCell) => cheering && wins(cell);

	/** Lines to circle: the ones just claimed, then every line the winner holds. */
	const circled = $derived(
		lines.filter(({ index }) => {
			const owner = owners[index];
			if (owner !== 0 && owner !== 1) return false;
			return fresh.has(index) || (cheering && wins(owner));
		})
	);

	function label(square: number): string {
		const cell = game.board[square];
		const where = `${COLUMNS[square % MAJORITY_SIZE]}${Math.floor(square / MAJORITY_SIZE) + 1}`;
		const what = cell === null || cell === undefined ? i18n.t.empty : stoneNames[cell];
		return canPlay.has(square) ? `${where}, ${what}, ${i18n.t.canPlayHere}` : `${where}, ${what}`;
	}
</script>

<PlayerChips {names} turn={game.turn} {score} {asleep} happy={[cheers(0), cheers(1)]} />

<div class="table">
	<div class="board" role="group" aria-label={i18n.t.board} style:--claim-ms="{CLAIM_MS}ms">
		{#each game.board as cell, square (square)}
			{@const row = Math.floor(square / MAJORITY_SIZE) + 2}
			{@const column = (square % MAJORITY_SIZE) + 2}
			{#if square === MAJORITY_CENTRE}
				<div
					class="cell centre"
					role="img"
					aria-label={i18n.t.nobodysMochi}
					style:grid-area="{row} / {column}"
				>
					<i class="stone neutral asleep"></i>
				</div>
			{:else}
				<button
					class="cell"
					class:legal={canPlay.has(square)}
					disabled={!canPlay.has(square)}
					aria-label={label(square)}
					style:grid-area="{row} / {column}"
					onclick={() => onplay(square)}
				>
					{#if cell !== null}
						<i
							class="stone {cell === 0 ? 'cocoa' : 'cream'}"
							class:placed={!cheering && placed === square}
							class:asleep={asleep === cell && !cheering}
							class:happy={cheers(cell)}
							class:cheer={cheers(cell)}
							style:--wave="{(column + row - 4) * 55}ms"
						></i>
					{/if}
				</button>
			{/if}
		{/each}

		<!-- Past each end of a line, a marker shows who holds it. -->
		{#each lines as { index, markers } (index)}
			{@const owner = owners[index]}
			{#each markers as { row, column }, end (end)}
				<span class="marker" aria-hidden="true" style:grid-area="{row} / {column}">
					{#if owner === 0 || owner === 1}
						<i
							class="stone {owner === 0 ? 'cocoa' : 'cream'}"
							class:pop={fresh.has(index)}
							class:happy={cheering && wins(owner)}
						></i>
					{:else}
						<i class="pip" class:tied={owner === 'tie'}></i>
					{/if}
				</span>
			{/each}
		{/each}

		<svg class="loops" viewBox="0 0 6 6" aria-hidden="true">
			{#each circled as { index, loop } (index)}
				<g class={owners[index] === 0 ? 'cocoa' : 'cream'}>
					<rect class="edge" {...loop} height="0.92" rx="0.46" pathLength="1" />
					<rect class="ink" {...loop} height="0.92" rx="0.46" pathLength="1" />
				</g>
			{/each}
		</svg>
	</div>
	{#if cheering && confetti}<Confetti />{/if}
</div>

<style>
	.table {
		position: relative;
		display: grid;
		/* Never taller than the screen, so the whole board is always reachable. */
		inline-size: min(100%, 100dvb - 19rem);
		min-inline-size: 15rem;
		justify-self: center;
		font-size: clamp(1.25rem, 9vw, 3rem);
	}

	.board {
		position: relative;
		display: grid;
		grid-template: 0.5fr repeat(5, 1fr) 0.5fr / 0.5fr repeat(5, 1fr) 0.5fr;
		aspect-ratio: 1;
		/* Markers are sized from the board, as their own grid cells are not all one shape. */
		container-type: inline-size;
	}

	/* Squares touch in the grid so the loops line up; the margin makes the gaps. */
	.cell {
		display: grid;
		place-items: center;
		min-block-size: 0;
		min-inline-size: 0;
		margin: 2px;
		padding: 0;
		border: 0;
		border-radius: 22%;
		background: var(--felt);
		box-shadow: inset 0 -3px 0 var(--felt-shade);
	}

	.cell.legal {
		cursor: pointer;
	}

	.cell.legal:active {
		translate: 0 2px;
		box-shadow: inset 0 -1px 0 var(--felt-shade);
	}

	.cell.centre {
		background: color-mix(in srgb, var(--felt), var(--accent) 22%);
		box-shadow: inset 0 -3px 0 color-mix(in srgb, var(--felt-shade), var(--accent) 22%);
	}

	.cell .stone {
		inline-size: 76%;
		font-size: 0.7em;
	}

	.marker {
		display: grid;
		place-items: center;
		min-block-size: 0;
		min-inline-size: 0;
	}

	.marker .stone {
		inline-size: 6cqi;
		font-size: 0.3em;
	}

	.pip {
		inline-size: 2.4cqi;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--muted);
		opacity: 0.3;
	}

	/* A line nobody took is crossed off with a little dash. */
	.pip.tied {
		inline-size: 4.4cqi;
		aspect-ratio: 3;
		border-radius: 999px;
		opacity: 0.6;
	}

	.loops {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		pointer-events: none;
	}

	.loops rect {
		fill: none;
		stroke-linecap: round;
		stroke-dasharray: 1;
		animation: circle 460ms ease-out var(--claim-ms) backwards;
	}

	.loops .edge {
		stroke: rgb(90 60 60 / 0.35);
		stroke-width: 0.12;
	}

	.loops .ink {
		stroke-width: 0.08;
	}

	.loops .cocoa .ink {
		stroke: var(--cocoa);
	}

	.loops .cream .ink {
		stroke: var(--cream);
	}

	@keyframes circle {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}

	/* A new stone drops in and squishes as it lands. */
	.stone.placed {
		animation: land 340ms ease-out backwards;
	}

	@keyframes land {
		0% {
			translate: 0 -45%;
			scale: 0.7 0.9;
			opacity: 0;
		}
		45% {
			translate: 0 0;
			scale: 1.22 0.78;
			opacity: 1;
		}
		72% {
			scale: 0.94 1.08;
		}
		100% {
			scale: 1 1;
		}
	}

	/* A marker pops up when its line is claimed. */
	.stone.pop {
		animation: pop 380ms cubic-bezier(0.3, 1.6, 0.5, 1) var(--claim-ms) backwards;
	}

	@keyframes pop {
		from {
			scale: 0;
		}
		to {
			scale: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.stone.placed,
		.stone.pop,
		.loops rect {
			animation: none;
		}
	}
</style>
