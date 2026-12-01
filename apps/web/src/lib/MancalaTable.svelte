<script lang="ts">
	import {
		ownerOf,
		pitsOf,
		sowPath,
		storeOf,
		type MancalaMove,
		type MancalaState,
		type Seat
	} from '@asobo/games';
	import Confetti from './Confetti.svelte';
	import { SOW_STEP_MS, sowTime } from './games/mancala.ts';
	import type { TableProps } from './games/types.ts';
	import { fill, i18n } from './i18n.svelte.ts';
	import PlayerChips from './PlayerChips.svelte';

	let {
		state: game,
		names,
		legal,
		last,
		winner,
		confetti,
		asleep,
		perspective,
		onplay
	}: TableProps<MancalaState, MancalaMove> = $props();

	/** Seeds drawn in a hollow before the rest are left to the number. */
	const PIT_SEEDS = 15;
	const STORE_SEEDS = 30;

	const canPlay = $derived(new Set(legal));

	// The board turns so this device's player has the near row and the store on
	// the right. Seeds always travel anticlockwise: along the near row, up
	// through that store, and back along the far row.
	const near = $derived<Seat>(perspective ?? 0);
	const far = $derived<Seat>(near === 0 ? 1 : 0);
	const hollows = $derived([
		{ hollow: storeOf(far), column: 1, row: 0 },
		...pitsOf(far).map((hollow, i) => ({ hollow, column: 7 - i, row: 1 })),
		...pitsOf(near).map((hollow, i) => ({ hollow, column: 2 + i, row: 2 })),
		{ hollow: storeOf(near), column: 8, row: 0 }
	]);

	/**
	 * The seed counts on screen. They trail the real ones while a move plays
	 * out, one seed at a time.
	 */
	let shown = $state.raw<readonly number[]>([]);
	let sowing = $state(false);

	$effect(() => {
		const settled = game.pits;
		const move = last;
		if (!move || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			shown = settled;
			sowing = false;
			return;
		}

		const path = sowPath(move.before.pits, move.move);
		const pits = move.before.pits.slice();
		pits[move.move] = 0;
		let dropped = 0;
		const drop = () => {
			if (dropped === path.length) {
				// Captures and the final sweep happen all at once, after the last seed.
				shown = settled;
				clearInterval(timer);
				return;
			}
			pits[path[dropped++]!]!++;
			shown = pits.slice();
		};
		sowing = true;
		drop();
		const timer = setInterval(drop, SOW_STEP_MS);
		return () => clearInterval(timer);
	});

	const score = $derived([shown[storeOf(0)] ?? 0, shown[storeOf(1)] ?? 0] as const);

	/** True shortly after the game ends, once the last seeds are home. */
	let cheering = $state(false);

	$effect(() => {
		if (winner === null) {
			cheering = false;
			return;
		}
		const wait = last ? sowTime(last.before, last.move) + 400 : 0;
		const timer = setTimeout(() => (cheering = true), wait);
		return () => clearTimeout(timer);
	});

	const cheers = (owner: Seat) => cheering && (winner === 'draw' || winner === owner);
	const colour = (owner: Seat) => (owner === 0 ? 'cocoa' : 'cream');
</script>

<PlayerChips {names} turn={game.turn} {score} {asleep} happy={[cheers(0), cheers(1)]} />

<div class="table">
	<div class="board" class:sowing role="group" aria-label={i18n.t.board}>
		{#each hollows as { hollow, column, row } (hollow)}
			{@const owner = ownerOf(hollow)}
			{@const seeds = shown[hollow] ?? 0}
			{#if row === 0}
				<div
					class="store {colour(owner)}"
					role="img"
					aria-label={fill(i18n.t.store, { name: names[owner], count: String(seeds) })}
					style:grid-column={column}
				>
					<span class="count">{seeds}</span>
					<span class="seeds">
						{#each { length: Math.min(seeds, STORE_SEEDS) }, i (i)}
							<i class="seed s{(hollow + i) % 3}"></i>
						{/each}
					</span>
					<i
						class="stone {colour(owner)}"
						class:asleep={asleep === owner && !cheering}
						class:happy={cheers(owner)}
						class:cheer={cheers(owner)}
					></i>
				</div>
			{:else}
				<button
					class="pit {colour(owner)}"
					class:far={row === 1}
					class:fresh={last?.move === hollow}
					disabled={!canPlay.has(hollow)}
					aria-label={fill(i18n.t.pit, {
						n: String(pitsOf(owner).indexOf(hollow) + 1),
						count: String(seeds)
					})}
					style:grid-column={column}
					style:grid-row={row}
					onclick={() => onplay(hollow)}
				>
					<span class="seeds">
						{#each { length: Math.min(seeds, PIT_SEEDS) }, i (i)}
							<i class="seed s{(hollow + i) % 3}"></i>
						{/each}
					</span>
					<span class="count">{seeds}</span>
				</button>
			{/if}
		{/each}
	</div>
	{#if cheering && confetti}<Confetti />{/if}
</div>

<style>
	/* Every size inside is a share of the board's width, so it scales as one piece. */
	.table {
		position: relative;
		container-type: inline-size;
		/* Never taller than the screen, so the whole board is always reachable. */
		inline-size: min(100%, (100dvb - 19rem) * 1.7);
		min-inline-size: 15rem;
		justify-self: center;
	}

	.board {
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		grid-template-rows: repeat(2, auto);
		gap: 1.6cqi;
		padding: 3cqi;
		border-radius: 1.375rem;
		background: var(--felt);
		box-shadow: inset 0 -5px 0 var(--felt-shade);
		/* The board is a physical object, so its ink doesn't follow the theme. */
		color: var(--cocoa-shade);
	}

	.pit,
	.store {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.6cqi;
		min-inline-size: 0;
		min-block-size: 0;
		margin: 0;
		padding: 1.2cqi 0.5cqi;
		border: 0;
		border-radius: 5.2cqi;
		box-shadow: inset 0 0.7cqi 0 rgb(0 0 0 / 0.08);
	}

	/* A faint tint shows whose side a hollow is on. */
	.pit.cocoa,
	.store.cocoa {
		background: color-mix(in srgb, var(--felt-shade), var(--cocoa) 16%);
	}

	.pit.cream,
	.store.cream {
		background: color-mix(in srgb, var(--felt-shade), var(--cream) 55%);
	}

	.pit {
		aspect-ratio: 1 / 2.3;
		outline: 0.6cqi solid transparent;
		outline-offset: 0;
		transition: outline-color 150ms ease-out;
	}

	/* The far row keeps its numbers along the outside edge too. */
	.pit.far {
		flex-direction: column-reverse;
	}

	.store {
		grid-row: 1 / span 2;
	}

	/* The pit just played is marked until the next move, so the other player can spot it. */
	.pit.fresh {
		outline-color: var(--accent-shade);
		outline-style: dashed;
	}

	.pit:enabled {
		cursor: pointer;
		outline-color: var(--accent);
		outline-style: solid;
	}

	.pit:enabled:active {
		background: var(--accent);
	}

	@media (hover: hover) {
		.pit:enabled:hover {
			background: color-mix(in srgb, var(--accent), var(--cream) 45%);
		}
	}

	.pit:focus-visible {
		outline: 3px solid var(--ink);
		outline-offset: 2px;
	}

	.seeds {
		flex: 1;
		display: flex;
		flex-wrap: wrap;
		place-content: center;
		gap: 0.35cqi;
		min-block-size: 0;
	}

	/* Seeds are little dango: pink, white and kinako. */
	.seed {
		inline-size: 2.6cqi;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--accent);
		box-shadow:
			inset 0 -0.45cqi 0 rgb(0 0 0 / 0.14),
			0 1px 1px rgb(90 60 60 / 0.35);
	}

	.seed.s1 {
		background: var(--cream);
	}

	.seed.s2 {
		background: #f3cf7a;
	}

	/* A seed pops as it drops in. Only while a move plays, not when the board first appears. */
	.sowing .seed {
		animation: drop 240ms cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
	}

	@keyframes drop {
		from {
			scale: 0;
			translate: 0 -60%;
		}
	}

	.count {
		font-size: max(0.75rem, 3.6cqi);
		font-weight: 900;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.store .stone {
		inline-size: 82%;
		font-size: 1.4cqi;
		flex: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.sowing .seed {
			animation: none;
		}
	}
</style>
