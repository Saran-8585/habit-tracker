import { cn } from '../../utils/cn';

export function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        'w-full px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white text-gray-900',
        'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary',
        'dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}
