<script lang="ts">
	import type { GameId } from '@asobo/games';

	/**
	 * One small picture for each step of a game's how-to-play guide. Most of
	 * them loop a little animation of the move the step describes.
	 */
	let { id, step }: { id: GameId; step: number } = $props();

	const scene = $derived(`${id}-${step}`);

	type Colour = 'cocoa' | 'cream' | 'pink';

	/** The little Mancala board: four pits a side keeps it readable at this size. */
	const PIT_X = [36, 52, 68, 84];
</script>

<svg viewBox="0 0 120 72" aria-hidden="true">
	<!-- A mochi with its face, drawn in a 100-unit circle and scaled to radius r. -->
	{#snippet mochi(x: number, y: number, r: number, colour: Colour, happy = false)}
		<g transform="translate({x} {y}) scale({r / 50})" class="mochi {colour}">
			<circle r="50" class="body" />
			<circle cx="-25" cy="11" r="9" class="blush" />
			<circle cx="25" cy="11" r="9" class="blush" />
			{#if happy}
				<path d="M-21 0L-14 -8L-7 0M7 0L14 -8L21 0M-6 7Q0 15 6 7" class="smile" />
			{:else if colour === 'pink'}
				<!-- Nobody's mochi is always dozing. -->
				<path d="M-21 -5Q-14 3 -7 -5M7 -5Q14 3 21 -5" class="smile" />
			{:else}
				<circle cx="-14" cy="-4" r="7" class="eye" />
				<circle cx="14" cy="-4" r="7" class="eye" />
			{/if}
		</g>
	{/snippet}

	{#snippet seed(x: number, y: number, kind: number)}
		<circle cx={x} cy={y} r="2.5" class="seed s{kind % 3}" />
	{/snippet}

	{#snippet sparkle(x: number, y: number, size = 1)}
		<path
			class="sparkle"
			transform="translate({x} {y}) scale({size})"
			d="M0 -6Q0 0 6 0Q0 0 0 6Q0 0 -6 0Q0 0 0 -6Z"
		/>
	{/snippet}

	<!-- A row of four Reversi squares. -->
	{#snippet squares()}
		{#each [9, 35, 61, 87] as x (x)}
			<rect {x} y="25" width="22" height="22" rx="4" class="hollow" />
		{/each}
	{/snippet}

	<!-- A three-by-three block of squares. -->
	{#snippet nine()}
		{#each [6, 27, 48] as y (y)}
			{#each [30, 51, 72] as x (x)}
				<rect {x} {y} width="18" height="18" rx="4" class="hollow" />
			{/each}
		{/each}
	{/snippet}

	<!-- The holes of a Four in a Row frame. -->
	{#snippet holes(xs: number[], ys: number[], r: number)}
		{#each ys as cy (cy)}
			{#each xs as cx (cx)}
				<circle {cx} {cy} {r} class="hollow" />
			{/each}
		{/each}
	{/snippet}

	<!-- A square of dots with the faint lines still to be drawn between them. -->
	{#snippet dotGrid()}
		<path class="track" d="M36 12H84M36 36H84M36 60H84M36 12V60M60 12V60M84 12V60" />
	{/snippet}

	{#snippet dotPoints()}
		{#each [12, 36, 60] as cy (cy)}
			{#each [36, 60, 84] as cx (cx)}
				<circle {cx} {cy} r="3" class="dot" />
			{/each}
		{/each}
	{/snippet}

	{#snippet tray()}
		<circle cx="60" cy="36" r="31" class="tray" />
	{/snippet}

	<!-- The Mancala board: the far side and its store are cream's, the near side cocoa's. -->
	{#snippet board()}
		<rect x="8" y="12" width="14" height="48" rx="7" class="pit far" />
		<rect x="98" y="12" width="14" height="48" rx="7" class="pit near" />
		{#each PIT_X as x (x)}
			<rect x={x - 6.5} y="12" width="13" height="21" rx="6.5" class="pit far" />
			<rect x={x - 6.5} y="39" width="13" height="21" rx="6.5" class="pit near" />
		{/each}
	{/snippet}

	<!-- Marks the pit being picked up. -->
	{#snippet picked(x: number)}
		<rect x={x - 6.5} y="39" width="13" height="21" rx="6.5" class="ring pulse" />
	{/snippet}

	<rect width="120" height="72" rx="10" class="felt" />

	{#if scene === 'reversi-0'}
		<!-- A cocoa stone lands at the end of the row, trapping two cream ones. -->
		{@render squares()}
		{@render mochi(20, 36, 9, 'cocoa')}
		{@render mochi(46, 36, 9, 'cream')}
		{@render mochi(72, 36, 9, 'cream')}
		<rect x="87" y="25" width="22" height="22" rx="4" class="ring pulse" />
		<g class="move" style:--from="0 -30px">{@render mochi(98, 36, 9, 'cocoa')}</g>
	{:else if scene === 'reversi-1'}
		<!-- The two trapped stones turn to cocoa. -->
		{@render squares()}
		{@render mochi(20, 36, 9, 'cocoa')}
		{@render mochi(98, 36, 9, 'cocoa')}
		{#each [46, 72] as x (x)}
			<g class="early">{@render mochi(x, 36, 9, 'cream')}</g>
			<g class="late">{@render mochi(x, 36, 9, 'cocoa', true)}</g>
		{/each}
	{:else if scene === 'reversi-2'}
		<!-- More cocoa stones than cream ones. -->
		<g class="bob">
			{@render mochi(31, 26, 9, 'cocoa', true)}
			{@render mochi(21, 45, 9, 'cocoa', true)}
			{@render mochi(41, 45, 9, 'cocoa', true)}
		</g>
		<path class="more" d="M56 28L66 36L56 44" />
		{@render mochi(82, 45, 9, 'cream')}
		{@render mochi(102, 45, 9, 'cream')}
	{:else if scene === 'four-0'}
		<!-- A piece falls down a column and rests on the one below. -->
		{@render holes([30, 50, 70, 90], [18, 36, 54], 8)}
		{@render mochi(30, 54, 7.4, 'cocoa')}
		{@render mochi(50, 54, 7.4, 'cream')}
		{@render mochi(70, 54, 7.4, 'cream')}
		{@render mochi(90, 54, 7.4, 'cocoa')}
		<g class="move" style:--from="0 -40px">{@render mochi(50, 36, 7.4, 'cocoa')}</g>
	{:else if scene === 'four-1'}
		<!-- Four cocoa pieces in a diagonal line. -->
		{@render holes([36, 52, 68, 84], [12, 28, 44, 60], 7)}
		<path class="winline" d="M36 60L84 12" />
		{#each [[52, 60], [68, 60], [68, 44], [84, 44], [84, 28]] as [x, y] (`${x}-${y}`)}
			{@render mochi(x!, y!, 6.5, 'cream')}
		{/each}
		{@render mochi(84, 60, 6.5, 'cocoa')}
		<g class="bob">
			{#each [[36, 60], [52, 44], [68, 28], [84, 12]] as [x, y] (`${x}-${y}`)}
				{@render mochi(x!, y!, 6.5, 'cocoa', true)}
			{/each}
		</g>
	{:else if scene === 'four-2'}
		<!-- Three cream pieces in a row, and a cocoa piece dropping in to stop the fourth. -->
		{@render holes([30, 50, 70, 90], [18, 36, 54], 8)}
		{@render mochi(30, 54, 7.4, 'cream')}
		{@render mochi(50, 54, 7.4, 'cream')}
		{@render mochi(70, 54, 7.4, 'cream')}
		{@render mochi(30, 36, 7.4, 'cocoa')}
		{@render mochi(50, 36, 7.4, 'cocoa')}
		<circle cx="90" cy="54" r="8" class="ring pulse" />
		<g class="move" style:--from="0 -58px">{@render mochi(90, 54, 7.4, 'cocoa')}</g>
	{:else if scene === 'dots-0'}
		<!-- One line being drawn between two dots. -->
		{@render dotGrid()}
		<path class="line" d="M60 36V60M60 60H84" />
		<path class="line fresh draw" pathLength="1" d="M36 12H60" />
		{@render dotPoints()}
	{:else if scene === 'dots-1'}
		<!-- The fourth side closes a box, and a mochi pops into it. -->
		{@render dotGrid()}
		<rect x="36" y="12" width="24" height="24" class="claimed late" />
		<path class="line" d="M60 12H36V36H60M60 36H84" />
		<path class="line fresh draw" pathLength="1" d="M60 12V36" />
		<g class="late">{@render mochi(48, 24, 7.5, 'cocoa', true)}</g>
		{@render dotPoints()}
	{:else if scene === 'dots-2'}
		<!-- A full board, with three of the four boxes claimed by cocoa. -->
		<rect x="36" y="12" width="48" height="48" class="claimed" />
		<path class="line" d="M36 12H84M36 36H84M36 60H84M36 12V60M60 12V60M84 12V60" />
		{@render mochi(72, 24, 7.5, 'cream')}
		<g class="bob">
			{@render mochi(48, 24, 7.5, 'cocoa', true)}
			{@render mochi(48, 48, 7.5, 'cocoa', true)}
			{@render mochi(72, 48, 7.5, 'cocoa', true)}
		</g>
		{@render dotPoints()}
	{:else if scene === 'flick-0'}
		<!-- A finger pulls back on a mochi; an arrow shows where it will go. -->
		{@render tray()}
		<path class="aim" d="M57 31L74 18M74 18L67.5 18.5M74 18L72 24.5" />
		<path class="pull" d="M48 38L33 50" />
		<circle cx="31" cy="51.5" r="4.5" class="finger pulse" />
		{@render mochi(52, 35, 8, 'cocoa')}
		{@render mochi(76, 44, 8, 'cream')}
	{:else if scene === 'flick-1'}
		<!-- A cocoa mochi slides in and bumps a cream one off the edge. -->
		{@render tray()}
		<g class="away" style:--to="34px 0">{@render mochi(73, 36, 8, 'cream')}</g>
		<g class="slide" style:--from="-22px 0">{@render mochi(56, 36, 8, 'cocoa')}</g>
	{:else if scene === 'flick-2'}
		<!-- Only cocoa mochi are left on the tray. -->
		{@render tray()}
		<g class="bob">
			{@render mochi(50, 40, 8, 'cocoa', true)}
			{@render mochi(70, 30, 8, 'cocoa', true)}
		</g>
		{@render sparkle(96, 16, 1.1)}
		{@render sparkle(106, 28, 0.7)}
	{:else if scene === 'mancala-0'}
		<!-- A pit is picked up and its seeds drop one by one into the pits after it. -->
		{@render board()}
		{#each PIT_X as x, i (x)}
			{@render seed(x - 3, 20, i)}
			{@render seed(x + 3, 20, i + 1)}
			{@render seed(x, 25.5, i + 2)}
		{/each}
		{#each [52, 68, 84] as x, i (x)}
			{@render seed(x - 3, 52, i + 1)}
			{@render seed(x + 3, 52, i + 2)}
			<g class="move" style:--from="0 -9px" style:animation-delay="{i * 0.3}s">
				{@render seed(x, 46.5, i)}
			</g>
		{/each}
		{@render picked(36)}
		<path class="aim" d="M43 66H88Q104 66 105 62M105 62L101.5 65M105 62L107.5 66" />
	{:else if scene === 'mancala-1'}
		<!-- The last seed lands in the store, so the same player goes again. -->
		{@render board()}
		{@render seed(84, 52, 2)}
		<g class="move" style:--from="0 -9px">{@render seed(84, 46.5, 0)}</g>
		{@render seed(105, 42, 1)}
		<g class="move" style:--from="0 -9px" style:animation-delay="0.3s">
			{@render seed(105, 34, 0)}
		</g>
		{@render picked(68)}
		<g class="late">
			{@render sparkle(105, 20, 0.9)}
		</g>
	{:else if scene === 'mancala-2'}
		<!-- The last seed lands in an empty pit, and the seeds facing it go to the store. -->
		{@render board()}
		{@render picked(36)}
		<rect x="45.5" y="12" width="13" height="48" rx="6.5" class="ring" />
		<g class="early">
			{@render seed(49, 20, 0)}
			{@render seed(55, 20, 1)}
			{@render seed(52, 25.5, 2)}
			<g class="move" style:--from="-16px 0">{@render seed(52, 50, 1)}</g>
		</g>
		<g class="late">
			{@render seed(102, 30, 0)}
			{@render seed(108, 30, 1)}
			{@render seed(102, 36, 2)}
			{@render seed(108, 36, 1)}
		</g>
		{@render seed(84, 50, 0)}
		{@render seed(68, 22, 2)}
	{:else if scene === 'mancala-3'}
		<!-- Every seed is in a store, and cocoa's holds more. -->
		{@render board()}
		{#each [0, 1, 2] as row (row)}
			{@render seed(12, 28 + row * 6, row)}
			{@render seed(18, 28 + row * 6, row + 1)}
		{/each}
		{#each [0, 1, 2, 3, 4, 5] as row (row)}
			{@render seed(102, 21 + row * 6, row + 1)}
			{@render seed(108, 21 + row * 6, row + 2)}
		{/each}
		<g class="bob">{@render mochi(60, 36, 11, 'cocoa', true)}</g>
	{:else if scene === 'majority-0'}
		<!-- A cocoa mochi lands on an empty square beside the one that is nobody's. -->
		{@render nine()}
		{@render mochi(60, 36, 7.5, 'pink')}
		{@render mochi(39, 15, 7.5, 'cream')}
		{@render mochi(81, 57, 7.5, 'cocoa')}
		<rect x="72" y="6" width="18" height="18" rx="4" class="ring pulse" />
		<g class="move" style:--from="0 -22px">{@render mochi(81, 15, 7.5, 'cocoa')}</g>
	{:else if scene === 'majority-1'}
		<!-- The last square of a row fills: three cocoa against two cream, so cocoa circles it. -->
		{#each [9, 31, 53, 75, 97] as x (x)}
			<rect {x} y="27" width="18" height="18" rx="4" class="hollow" />
		{/each}
		{@render mochi(18, 36, 7.5, 'cocoa')}
		{@render mochi(40, 36, 7.5, 'cream')}
		{@render mochi(62, 36, 7.5, 'cocoa')}
		{@render mochi(84, 36, 7.5, 'cream')}
		<g class="move" style:--from="0 -30px">{@render mochi(106, 36, 7.5, 'cocoa')}</g>
		<rect x="5" y="23" width="114" height="26" rx="13" class="loop late" />
		<g class="late">{@render sparkle(104, 13, 0.9)}</g>
	{:else if scene === 'majority-2'}
		<!-- Four circled lines, and a very pleased cocoa mochi. -->
		{#each [12, 26, 40, 54] as y (y)}
			<rect x="16" {y} width="42" height="7" rx="3.5" class="loop" />
		{/each}
		<g class="bob">{@render mochi(86, 38, 13, 'cocoa', true)}</g>
		{@render sparkle(104, 16, 1)}
		{@render sparkle(68, 14, 0.7)}
	{:else if scene === 'three-0'}
		<!-- A third cocoa mochi lands and finishes a diagonal. -->
		{@render nine()}
		<path class="winline late" d="M39 57L81 15" />
		{@render mochi(39, 15, 7.5, 'cream')}
		{@render mochi(81, 57, 7.5, 'cream')}
		{@render mochi(39, 57, 7.5, 'cocoa')}
		{@render mochi(60, 36, 7.5, 'cocoa')}
		<g class="move" style:--from="0 -22px">{@render mochi(81, 15, 7.5, 'cocoa')}</g>
	{:else if scene === 'three-1'}
		<!-- With three cocoa mochi down, the oldest one hops across to the chosen square. -->
		{@render nine()}
		{@render mochi(60, 15, 7.5, 'cream')}
		{@render mochi(81, 57, 7.5, 'cream')}
		{@render mochi(60, 36, 7.5, 'cocoa')}
		{@render mochi(39, 57, 7.5, 'cocoa')}
		<rect x="72" y="27" width="18" height="18" rx="4" class="ring pulse" />
		<g class="slide" style:--from="-42px -21px">{@render mochi(81, 36, 7.5, 'cocoa')}</g>
	{:else if scene === 'three-2'}
		<!-- It is cocoa's turn, so cocoa's oldest mochi is see-through: it is about to move. -->
		{@render nine()}
		{@render mochi(60, 36, 7.5, 'cocoa')}
		{@render mochi(39, 57, 7.5, 'cocoa')}
		{@render mochi(81, 57, 7.5, 'cream')}
		{@render mochi(60, 57, 7.5, 'cream')}
		<g class="fading pulse">{@render mochi(39, 15, 7.5, 'cocoa')}</g>
		{@render mochi(81, 15, 7.5, 'cream')}
	{/if}
</svg>

<style>
	svg {
		display: block;
		inline-size: 100%;
		/* Every loop runs on the same clock, so the parts of a picture stay in step. */
		--loop: 3.2s;
	}

	.felt {
		fill: var(--felt);
	}

	.hollow {
		fill: var(--felt-shade);
	}

	.cocoa .body {
		fill: var(--cocoa);
	}

	.cream .body {
		fill: var(--cream);
	}

	.body {
		stroke: rgb(90 60 60 / 0.25);
		stroke-width: 3;
	}

	.blush {
		fill: var(--blush);
	}

	.pink .body {
		fill: var(--accent);
	}

	.pink .smile {
		stroke: var(--accent-ink);
	}

	.cocoa .eye {
		fill: var(--cream);
	}

	.cream .eye {
		fill: var(--cocoa);
	}

	.smile {
		fill: none;
		stroke-width: 5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.cocoa .smile {
		stroke: var(--cream);
	}

	.cream .smile {
		stroke: var(--cocoa);
	}

	.seed {
		fill: var(--accent);
		stroke: rgb(90 60 60 / 0.3);
		stroke-width: 0.5;
	}

	.seed.s1 {
		fill: var(--cream);
	}

	.seed.s2,
	.sparkle {
		fill: #f3cf7a;
	}

	.sparkle {
		stroke: #dcae4a;
		stroke-width: 0.6;
		stroke-linejoin: round;
	}

	/* Where to look: the square, hole or pit the step is about. */
	.ring {
		fill: none;
		stroke: var(--accent-shade);
		stroke-width: 1.8;
		stroke-dasharray: 3.2 2.6;
		stroke-linecap: round;
	}

	.track,
	.line,
	.aim,
	.pull,
	.more,
	.winline {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.track {
		stroke: var(--felt-shade);
		stroke-width: 3;
	}

	.line {
		stroke: var(--cocoa);
		stroke-width: 3;
	}

	.line.fresh,
	.aim {
		stroke: var(--accent-shade);
	}

	.aim {
		stroke-width: 2.2;
	}

	.pull {
		stroke: var(--cocoa);
		stroke-width: 1.8;
		stroke-dasharray: 0.5 3.4;
	}

	.more {
		stroke: var(--cocoa);
		stroke-width: 3.5;
	}

	.winline {
		stroke: var(--accent);
		stroke-width: 6;
	}

	.dot {
		fill: var(--cocoa);
	}

	/* A piece that is about to move. */
	.fading {
		opacity: 0.5;
	}

	/* Drawn around a line that has been claimed. */
	.loop {
		fill: none;
		stroke: var(--cocoa);
		stroke-width: 2.2;
	}

	.claimed {
		fill: rgb(111 77 80 / 0.2);
	}

	.finger {
		fill: var(--accent);
		stroke: var(--accent-shade);
		stroke-width: 1.2;
	}

	.tray {
		fill: color-mix(in srgb, var(--felt), var(--cream) 60%);
		stroke: var(--felt-shade);
		stroke-width: 2.5;
	}

	.pit.near {
		fill: color-mix(in srgb, var(--felt-shade), var(--cocoa) 16%);
	}

	.pit.far {
		fill: color-mix(in srgb, var(--felt-shade), var(--cream) 55%);
	}

	/* A piece arrives from somewhere else, then rests until the loop restarts. */
	.move {
		animation: move var(--loop) cubic-bezier(0.4, 0, 0.3, 1) infinite backwards;
	}

	@keyframes move {
		0%,
		12% {
			translate: var(--from);
			opacity: 0;
		}
		20% {
			translate: var(--from);
			opacity: 1;
		}
		48%,
		100% {
			translate: 0 0;
			opacity: 1;
		}
	}

	/* The same, for a piece that is on the table the whole time. */
	.slide {
		animation: slide var(--loop) cubic-bezier(0.5, 0, 0.9, 0.6) infinite;
	}

	@keyframes slide {
		0%,
		18% {
			translate: var(--from);
		}
		44%,
		100% {
			translate: 0 0;
		}
	}

	/* Knocked away and gone. */
	.away {
		transform-box: fill-box;
		transform-origin: center;
		animation: away var(--loop) cubic-bezier(0.1, 0.6, 0.4, 1) infinite;
	}

	@keyframes away {
		0%,
		44% {
			translate: 0 0;
			scale: 1;
			opacity: 1;
		}
		72% {
			translate: var(--to);
			scale: 0.8;
			opacity: 1;
		}
		82%,
		100% {
			translate: var(--to);
			scale: 0.2;
			opacity: 0;
		}
	}

	/* Two halves of a change: what is there before, and what replaces it. */
	.early {
		animation: early var(--loop) ease-out infinite;
	}

	.late {
		animation: late var(--loop) ease-out infinite;
	}

	@keyframes early {
		0%,
		50% {
			opacity: 1;
		}
		58%,
		100% {
			opacity: 0;
		}
	}

	@keyframes late {
		0%,
		50% {
			opacity: 0;
		}
		58%,
		100% {
			opacity: 1;
		}
	}

	.draw {
		stroke-dasharray: 1;
		animation: draw var(--loop) ease-in-out infinite;
	}

	@keyframes draw {
		0%,
		14% {
			stroke-dashoffset: 1;
		}
		46%,
		100% {
			stroke-dashoffset: 0;
		}
	}

	.pulse {
		animation: pulse 1.6s ease-in-out infinite;
	}

	@keyframes pulse {
		50% {
			opacity: 0.35;
		}
	}

	/* The winners hop. */
	.bob {
		animation: bob 1.1s ease-in-out infinite;
	}

	@keyframes bob {
		50% {
			translate: 0 -2.5px;
		}
	}

	/* Without motion, each picture shows how its move ends. */
	@media (prefers-reduced-motion: reduce) {
		.move,
		.slide,
		.away,
		.early,
		.late,
		.draw,
		.pulse,
		.bob {
			animation: none;
		}

		.early {
			opacity: 0;
		}

		.away {
			translate: var(--to);
			opacity: 0.35;
		}

		.draw {
			stroke-dasharray: none;
		}
	}
</style>
