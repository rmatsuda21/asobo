<script lang="ts">
	import {
		nextToMove,
		THREE_SIZE,
		threeBoard,
		type ThreeCell,
		type ThreeMove,
		type ThreeState
	} from '@asobo/games';
	import Confetti from './Confetti.svelte';
	import { HOP_MS, LAND_MS, movedFrom } from './games/three.ts';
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
	}: TableProps<ThreeState, ThreeMove> = $props();

	const COLUMNS = 'ABC';
	const stoneNames = $derived([i18n.t.cocoa, i18n.t.cream] as const);
	const board = $derived(threeBoard(game));
	const canPlay = $derived(new Set(legal));
	const placed = $derived(last?.move ?? null);
	/** Where the last piece came from, if it was already on the board. */
	const from = $derived(last ? movedFrom(last.before, last.by) : null);

	/**
	 * The piece that is about to move: the oldest one of the player whose turn
	 * it is, once all three are down. The other player's stays solid until
	 * their turn comes round.
	 */
	const fading = $derived(game.turn === null ? null : nextToMove(game, game.turn));

	/** How far the last piece travelled, in squares, so it can hop in from there. */
	const hop = $derived.by(() => {
		if (placed === null || from === null) return null;
		return {
			dx: (from % THREE_SIZE) - (placed % THREE_SIZE),
			dy: Math.floor(from / THREE_SIZE) - Math.floor(placed / THREE_SIZE)
		};
	});

	/** True once the last piece has landed and the celebration can start. */
	let cheering = $state(false);

	$effect(() => {
		if (winner === null) {
			cheering = false;
			return;
		}
		const wait = placed === null ? 0 : (hop ? HOP_MS : LAND_MS) + 150;
		const timer = setTimeout(() => (cheering = true), wait);
		return () => clearTimeout(timer);
	});

	const cheers = (cell: ThreeCell) =>
		cheering && cell !== null && (winner === 'draw' || winner === cell);

	function label(square: number): string {
		const cell = board[square];
		const where = `${COLUMNS[square % THREE_SIZE]}${Math.floor(square / THREE_SIZE) + 1}`;
		if (cell === null || cell === undefined) {
			return canPlay.has(square)
				? `${where}, ${i18n.t.empty}, ${i18n.t.canPlayHere}`
				: `${where}, ${i18n.t.empty}`;
		}
		const what = stoneNames[cell];
		return fading === square ? `${where}, ${what}, ${i18n.t.movesNext}` : `${where}, ${what}`;
	}
</script>

<PlayerChips {names} turn={game.turn} {asleep} happy={[cheers(0), cheers(1)]} />

<div class="table">
	<div
		class="board"
		role="group"
		aria-label={i18n.t.board}
		style:--hop-ms="{HOP_MS}ms"
		style:--land-ms="{LAND_MS}ms"
	>
		{#each board as cell, square (square)}
			<button
				class="cell"
				class:legal={canPlay.has(square)}
				disabled={!canPlay.has(square)}
				aria-label={label(square)}
				onclick={() => onplay(square)}
			>
				{#if cell !== null}
					<!-- Keyed on the move, so a piece hopping onto a square always plays its animation. -->
					{#key placed === square ? last : null}
						<i
							class="stone {cell === 0 ? 'cocoa' : 'cream'}"
							class:placed={!cheering && placed === square && !hop}
							class:hopped={!cheering && placed === square && hop !== null}
							class:fading={fading === square}
							class:asleep={asleep === cell && !cheering}
							class:happy={cheers(cell)}
							class:cheer={cheers(cell)}
							style:--wave="{(square % THREE_SIZE) * 70}ms"
							style:--dx={placed === square ? hop?.dx : null}
							style:--dy={placed === square ? hop?.dy : null}
						></i>
					{/key}
				{/if}
			</button>
		{/each}
	</div>
	{#if cheering && confetti}<Confetti />{/if}
</div>

<style>
	.table {
		position: relative;
		display: grid;
		/* Never taller than the screen, so the whole board is always reachable. */
		inline-size: min(100%, 100dvb - 19rem, 24rem);
		min-inline-size: 15rem;
		justify-self: center;
		font-size: clamp(1.25rem, 9vw, 3rem);
	}

	.board {
		display: grid;
		grid-template: repeat(3, 1fr) / repeat(3, 1fr);
		aspect-ratio: 1;
		/* A hop is measured in squares, and a square is a third of the board. */
		container-type: inline-size;
		--square: calc(100cqi / 3);
	}

	/* Squares touch in the grid so a hop lands exactly; the margin makes the gaps. */
	.cell {
		display: grid;
		place-items: center;
		min-block-size: 0;
		min-inline-size: 0;
		margin: 3px;
		padding: 0;
		border: 0;
		border-radius: 18%;
		background: var(--felt);
		box-shadow: inset 0 -4px 0 var(--felt-shade);
	}

	.cell.legal {
		cursor: pointer;
	}

	.cell.legal:active {
		translate: 0 2px;
		box-shadow: inset 0 -2px 0 var(--felt-shade);
	}

	.cell .stone {
		inline-size: 72%;
		transition: opacity 240ms ease-out;
	}

	/* The piece that is about to move is see-through and sways. */
	.stone.fading {
		opacity: 0.45;
		animation: sway 1.5s ease-in-out infinite;
	}

	@keyframes sway {
		0%,
		100% {
			rotate: -5deg;
		}
		50% {
			rotate: 5deg;
		}
	}

	/* A new stone drops in and squishes as it lands. */
	.stone.placed {
		animation: land var(--land-ms) ease-out backwards;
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

	/* A stone already on the board jumps across from its old square. */
	.stone.hopped {
		position: relative;
		z-index: 1;
		animation: hop var(--hop-ms) cubic-bezier(0.4, 0, 0.3, 1) backwards;
	}

	@keyframes hop {
		0% {
			translate: calc(var(--dx) * var(--square)) calc(var(--dy) * var(--square));
			scale: 1 1;
			opacity: 0.45;
		}
		12% {
			translate: calc(var(--dx) * var(--square)) calc(var(--dy) * var(--square));
			scale: 1.14 0.84;
		}
		45% {
			scale: 1.2 1.26;
			opacity: 1;
		}
		78% {
			translate: 0 0;
			scale: 1.22 0.78;
		}
		90% {
			scale: 0.95 1.07;
		}
		100% {
			translate: 0 0;
			scale: 1 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.stone.fading,
		.stone.placed,
		.stone.hopped {
			animation: none;
		}
	}
</style>
