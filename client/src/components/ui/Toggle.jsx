import { cn } from '../../utils/cn';

export function Toggle({ enabled, onChange, label }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <div className={cn(
        'relative w-11 h-6 rounded-full transition-colors duration-200',
        enabled ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
      )}>
        <div className={cn(
          'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200',
          enabled && 'translate-x-5'
        )} />
        <input type="checkbox" className="sr-only" checked={enabled} onChange={onChange} />
      </div>
      {label && <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>}
    </label>
  );
}
