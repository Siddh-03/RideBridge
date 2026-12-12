import { cn } from '@/lib/utils';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import React from 'react';

const filled = 'bg-brand text-white hover:bg-brand-hover';
const outlined = 'border border-[#c3cbc6] bg-white text-ink hover:border-ink';

const buttonVariants = cva(
	'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50',
	{
		variants: {
			variant: {
				default: filled,
				brand: filled,
				destructive: 'bg-danger text-white hover:bg-danger-hover',
				outline: outlined,
				quiet: outlined,
				secondary: 'bg-surface text-ink hover:bg-line',
				ghost: 'text-ink hover:bg-surface',
				link: 'text-brand underline underline-offset-4 hover:text-brand-hover',
				soft: 'border border-brand bg-white text-brand hover:bg-brand-tint',
				danger: 'border border-danger/50 bg-white text-danger hover:bg-danger-tint',
			},
			size: {
				default: 'h-11 px-4',
				sm: 'h-9 px-3',
				lg: 'h-12 px-6 text-base',
				icon: 'h-10 w-10',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
	const Comp = asChild ? Slot : 'button';
	return (
		<Comp
			className={cn(buttonVariants({ variant, size, className }))}
			ref={ref}
			{...props}
		/>
	);
});
Button.displayName = 'Button';

export { Button, buttonVariants };
