/** Oremus's own pixel icons, drawn on small grids to sit beside the pixel type. Each is a list of [x, y, w, h] squares. */
type Rect = [number, number, number, number];

const ICONS = {
	moon: { size: [12, 12], rects: [[4, 0, 4, 1], [2, 1, 3, 1], [1, 2, 3, 1], [1, 3, 2, 1], [0, 4, 3, 3], [1, 7, 3, 1], [10, 7, 1, 1], [1, 8, 4, 1], [8, 8, 3, 1], [2, 9, 8, 1], [4, 10, 4, 1]] },
	sun: { size: [12, 12], rects: [[4, 3, 4, 6], [3, 4, 6, 4], [5, 0, 2, 2], [5, 10, 2, 2], [0, 5, 2, 2], [10, 5, 2, 2], [2, 2, 1, 1], [9, 2, 1, 1], [2, 9, 1, 1], [9, 9, 1, 1]] },
	menu: { size: [12, 12], rects: [[1, 2, 10, 1], [1, 5, 10, 1], [1, 8, 10, 1]] },
	close: { size: [12, 12], rects: [[2, 2, 1, 1], [3, 3, 1, 1], [4, 4, 1, 1], [5, 5, 2, 2], [7, 7, 1, 1], [8, 8, 1, 1], [9, 9, 1, 1], [9, 2, 1, 1], [8, 3, 1, 1], [7, 4, 1, 1], [4, 7, 1, 1], [3, 8, 1, 1], [2, 9, 1, 1]] },
	left: { size: [12, 12], rects: [[6, 2, 1, 1], [5, 3, 1, 1], [4, 4, 1, 1], [3, 5, 1, 2], [4, 7, 1, 1], [5, 8, 1, 1], [6, 9, 1, 1]] },
	right: { size: [12, 12], rects: [[5, 2, 1, 1], [6, 3, 1, 1], [7, 4, 1, 1], [8, 5, 1, 2], [7, 7, 1, 1], [6, 8, 1, 1], [5, 9, 1, 1]] },
	down: { size: [12, 12], rects: [[2, 4, 1, 1], [3, 5, 1, 1], [4, 6, 1, 1], [5, 7, 2, 1], [7, 6, 1, 1], [8, 5, 1, 1], [9, 4, 1, 1]] },
	check: { size: [12, 12], rects: [[2, 6, 1, 1], [3, 7, 1, 1], [4, 8, 1, 1], [5, 7, 1, 1], [6, 6, 1, 1], [7, 5, 1, 1], [8, 4, 1, 1], [9, 3, 1, 1]] },
	/** A decade of the Rosary: ten beads, the medal, and the crucifix. */
	beads: { size: [12, 12], rects: [[4, 0, 1, 1], [7, 0, 1, 1], [2, 1, 1, 1], [9, 1, 1, 1], [1, 3, 1, 1], [10, 3, 1, 1], [2, 5, 1, 1], [9, 5, 1, 1], [4, 6, 1, 1], [7, 6, 1, 1], [5, 7, 2, 1], [5, 8, 2, 4], [3, 9, 6, 1]] },
	/** The Jesse Tree: a shoot rising from the stump of Jesse, with three leaves. */
	tree: { size: [12, 12], rects: [[5, 0, 2, 1], [4, 1, 4, 1], [3, 2, 6, 2], [4, 4, 4, 1], [1, 4, 2, 1], [0, 5, 3, 1], [9, 4, 2, 1], [9, 5, 3, 1], [5, 5, 2, 4], [3, 6, 2, 1], [7, 6, 2, 1], [2, 9, 8, 1], [3, 10, 6, 2]] },
	/** Abstinence: an outline fish, on the type's own pixel grid. */
	fish: { size: [9, 6], rects: [[3, 0, 4, 1], [3, 5, 4, 1], [2, 1, 1, 1], [7, 1, 1, 1], [2, 4, 1, 1], [7, 4, 1, 1], [8, 2, 1, 2], [0, 1, 1, 1], [0, 4, 1, 1], [1, 2, 1, 2], [6, 2, 1, 1]] },
	music: { size: [12, 12], rects: [[7, 1, 4, 2], [4, 2, 3, 2], [4, 4, 1, 5], [10, 3, 1, 5], [2, 8, 3, 3], [8, 7, 3, 3]] },
	volume: { size: [12, 12], rects: [[1, 4, 2, 4], [3, 3, 1, 6], [4, 2, 1, 8], [5, 1, 1, 10], [7, 4, 1, 4], [9, 3, 1, 1], [10, 4, 1, 4], [9, 8, 1, 1]] },
	mute: { size: [12, 12], rects: [[1, 4, 2, 4], [3, 3, 1, 6], [4, 2, 1, 8], [5, 1, 1, 10], [8, 4, 1, 1], [11, 4, 1, 1], [9, 5, 2, 2], [8, 7, 1, 1], [11, 7, 1, 1]] }
} satisfies Record<string, { size: [number, number]; rects: Rect[] }>;

export type PixelIconName = keyof typeof ICONS;

/** `scale` is screen pixels per grid square; keep it a whole number so every square stays sharp. */
export function PixelIcon({ name, scale = 2, className }: { name: PixelIconName; scale?: number; className?: string }) {
	const { size, rects } = ICONS[name];
	return (
		// The size goes in style too, so a Button's own icon sizing cannot stretch the grid.
		<svg
			width={size[0] * scale}
			height={size[1] * scale}
			style={{ width: size[0] * scale, height: size[1] * scale }}
			viewBox={`0 0 ${size[0]} ${size[1]}`}
			shapeRendering="crispEdges"
			aria-hidden="true"
			className={className}
		>
			<g fill="currentColor">
				{rects.map(([x, y, w, h]) => (
					<rect key={`${x},${y}`} x={x} y={y} width={w} height={h} />
				))}
			</g>
		</svg>
	);
}
