export const departments = ['Sales', 'Engineering', 'Marketing', 'Operations'] as const
export type Department = (typeof departments)[number]

export const departmentColors: Record<Department, string> = {
    Sales: 'bg-chart-4/20 text-emerald-800 dark:text-emerald-300',
    Engineering: 'bg-primary/25 text-amber-800 dark:text-primary',
    Marketing: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
    Operations: 'bg-zinc-800 text-white',
}