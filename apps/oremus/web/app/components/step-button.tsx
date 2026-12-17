import { Button } from '@base-ui/react/button';
import { cn } from '~/lib/utils';
import { PixelIcon } from './pixel-icon';

/** A step in a reading or a prayer, with roomier targets in a phone sheet. */
export function StepButton({ current, roomy, className, children, ...props }: Omit<Button.Props, 'className'> & { current: boolean; roomy?: boolean; className?: string }) {
	return (
		<Button
			aria-current={current ? 'step' : undefined}
			className={cn(
				'flex w-full items-center gap-2 text-left hover:text-rubric hover:underline hover:decoration-dotted hover:underline-offset-4 focus-visible:outline-2 focus-visible:-outline-offset-2',
				roomy ? 'min-h-11 border-b text-lg' : 'py-0.5 text-base',
				current ? 'text-foreground' : 'text-muted-foreground',
				className
			)}
			{...props}
		>
			<span className="flex w-3 shrink-0 justify-center">{current && <PixelIcon name="right" scale={1} />}</span>
			{children}
		</Button>
	);
}
