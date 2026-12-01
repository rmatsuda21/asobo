<script lang="ts" generics="State, Move">
	import type { GameId } from '@asobo/games';
	import type { GameUI } from './games/types.ts';
	import HowToArt from './HowToArt.svelte';
	import { i18n } from './i18n.svelte.ts';

	/** A round "?" button that opens the game's rules as a few captioned pictures. */
	let { id, ui }: { id: GameId; ui: GameUI<State, Move> } = $props();

	let dialog = $state<HTMLDialogElement>();
	/** The pictures animate, so they are only drawn while the guide is open. */
	let open = $state(false);

	function show() {
		open = true;
		dialog?.showModal();
	}
</script>

<button class="help soft" aria-label={i18n.t.howToPlay} aria-haspopup="dialog" onclick={show}>
	<!-- Drawn, not typed: a "?" from the font sits low and to one side of the circle. -->
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path d="M8.5 9a3.5 3.5 0 1 1 5.25 3.03C12.6 12.7 12 13.4 12 14.6M12 18.5v.01" />
	</svg>
</button>

<dialog
	bind:this={dialog}
	aria-labelledby="how-to-title"
	onclose={() => (open = false)}
	onclick={(event) => {
		// A tap on the dimmed area around the card lands on the dialog itself.
		if (event.target === dialog) dialog?.close();
	}}
>
	{#if open}
		<div class="card">
			<p class="kicker">{i18n.t.howToPlay}</p>
			<h2 id="how-to-title">{i18n.t[ui.name]}</h2>
			<ol>
				{#each ui.howTo as caption, step (caption)}
					<li>
						<HowToArt {id} {step} />
						<p><b aria-hidden="true">{step + 1}</b>{i18n.t[caption]}</p>
					</li>
				{/each}
			</ol>
			<!-- svelte-ignore a11y_autofocus -->
			<button class="done soft" autofocus onclick={() => dialog?.close()}>{i18n.t.gotIt}</button>
		</div>
	{/if}
</dialog>

<style>
	.help {
		display: grid;
		place-items: center;
		inline-size: 2.75rem;
		block-size: 2.75rem;
		padding: 0;
		border-radius: 50%;
	}

	.help svg {
		inline-size: 1.375rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	dialog {
		inline-size: min(100% - 2 * var(--gutter), 24rem);
		max-block-size: calc(100dvb - 2rem);
		padding: 0;
		border: 0;
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--ink);
		box-shadow:
			inset 0 -4px 0 var(--shade),
			0 12px 32px rgb(60 30 40 / 0.35);
		overscroll-behavior: contain;
	}

	dialog::backdrop {
		background: rgb(43 34 36 / 0.55);
	}

	dialog[open] {
		animation: rise 220ms cubic-bezier(0.3, 1.4, 0.5, 1);
	}

	@keyframes rise {
		from {
			opacity: 0;
			translate: 0 1rem;
			scale: 0.96;
		}
	}

	.card {
		display: grid;
		gap: 0.25rem;
		padding: 1.25rem 1.25rem 1.5rem;
	}

	.kicker {
		color: var(--muted);
		font-size: 0.875rem;
		font-weight: 700;
	}

	h2 {
		font-size: 1.5rem;
	}

	ol {
		list-style: none;
		margin: 0.75rem 0 1rem;
		padding: 0;
		display: grid;
		gap: 1.125rem;
	}

	li {
		display: grid;
		gap: 0.5rem;
	}

	li p {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: start;
		gap: 0.625rem;
		font-weight: 700;
		line-height: 1.45;
	}

	/* The step number sits in a little pink mochi of its own. */
	li b {
		display: grid;
		place-items: center;
		inline-size: 1.5rem;
		block-size: 1.5rem;
		border-radius: 50%;
		background: var(--accent);
		color: var(--accent-ink);
		font-size: 0.8125rem;
		font-weight: 900;
		line-height: 1;
	}

	.done {
		justify-self: center;
		min-block-size: 3rem;
		padding-inline: 2rem;
		border-radius: 999px;
		background: var(--accent);
		color: var(--accent-ink);
		box-shadow: inset 0 -4px 0 var(--accent-shade);
		font-weight: 700;
	}

	@media (prefers-reduced-motion: reduce) {
		dialog[open] {
			animation: none;
		}
	}
</style>
