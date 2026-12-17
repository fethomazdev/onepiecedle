import { twMerge } from 'tailwind-merge'

export type ClassInput = string | false | null | undefined

export function cn(...inputs: ClassInput[]): string {
  return twMerge(inputs.filter(Boolean).join(' '))
}
