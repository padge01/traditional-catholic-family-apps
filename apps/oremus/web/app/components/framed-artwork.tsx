import { useState, type ComponentProps, type ReactNode } from 'react';
import { Artwork } from './artwork';
import { PixelIcon } from './pixel-icon';
import { Button } from './ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog';

type Props = Omit<ComponentProps<typeof Artwork>, 'className'> & {
	title: string;
	label: string;
	eyebrow?: string;
	children: ReactNode;
};

/** The frame opens the same picture and notes in evening colours. Only the mount dismisses the dialog. */
export function FramedArtwork({ title, label, eyebrow, children, loading, ...image }: Props) {
	const [open, setOpen] = useState(false);
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger
				className="block w-full cursor-zoom-in border-[3px] border-double border-gold bg-card p-2 shadow-[3px_3px_0_var(--border)]"
				aria-label={label}
			>
				<Artwork {...image} loading={loading} className="block h-auto w-full" />
			</DialogTrigger>
			<DialogContent
				showCloseButton={false}
				onClick={(e) => (e.target as HTMLElement).dataset.backdrop !== undefined && setOpen(false)}
				data-backdrop=""
				className="dark inset-0 block h-dvh w-screen max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none bg-black p-0 text-foreground ring-0 sm:max-w-none"
			>
				<div data-backdrop="" className="flex min-h-full flex-col items-center gap-6 px-4 pt-14 pb-10 md:flex-row md:justify-center md:gap-10 md:p-10">
					<Artwork
						{...image}
						className="max-h-[62dvh] w-auto max-w-full object-contain md:max-h-[calc(100dvh-5rem)] md:max-w-[calc(100%-26rem)]"
					/>
					<div className="flex w-full max-w-[60ch] flex-col gap-3 md:w-96 md:shrink-0">
						{eyebrow && <p className="text-sm text-rubric">{eyebrow}</p>}
						<DialogTitle className="font-heading text-[1.875rem] leading-[1.05] font-normal text-balance">{title}</DialogTitle>
						{children}
					</div>
				</div>
				<DialogClose render={<Button variant="ghost" className="absolute top-2 right-2 size-11 p-0 hover:bg-white/10" aria-label="Close" />}>
					<PixelIcon name="close" />
				</DialogClose>
			</DialogContent>
		</Dialog>
	);
}
