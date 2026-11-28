import { tv, type VariantProps } from 'tailwind-variants';

/**
 * One pill for every action. Always a centred, non-wrapping, non-shrinking flex row, so its label can
 * never be clipped or pushed off-centre inside its border (iOS Safari included).
 */
export const buttonVariants = tv({
	base: [
		'relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap leading-none select-none',
		'rounded-full border font-serif font-medium no-underline cursor-pointer',
		'transition-[color,background-color,border-color,box-shadow,filter] duration-150 ease-paper',
		'disabled:cursor-default disabled:opacity-40 aria-disabled:opacity-40',
		'[&_svg]:pointer-events-none [&_svg]:shrink-0'
	],
	variants: {
		variant: {
			primary: 'border-gold bg-gold font-semibold text-on-gold shadow-gold hover:brightness-105',
			secondary: 'border-rule bg-surface text-ink hover:border-gold',
			outline: 'border-gold bg-transparent text-gold hover:bg-gold hover:text-on-gold',
			ghost: 'border-transparent bg-transparent text-soft hover:bg-surface hover:text-ink',
			icon: 'border-rule bg-transparent text-soft hover:border-gold hover:bg-surface hover:text-ink'
		},
		size: {
			xs: 'h-8 px-3 text-[13.5px]',
			sm: 'h-9 px-3.5 text-[14.5px] pointer-coarse:h-10',
			md: 'h-11 px-5 text-base',
			lg: 'h-12 px-6 text-[17px]',
			icon: "size-9 p-0 after:absolute after:-inset-1 after:content-['']"
		},
		block: { true: 'w-full' }
	},
	compoundVariants: [{ variant: 'icon', size: ['sm', 'md', 'lg'], class: 'px-3' }],
	defaultVariants: { variant: 'secondary', size: 'md' }
});

export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
export type ButtonSize = VariantProps<typeof buttonVariants>['size'];
