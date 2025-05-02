/**
 * Delays calling a function until after a pause in activity.
 *
 * @param func - The function to debounce.
 * @param delay - How long to wait (in ms) after the last call before running it.
 * @returns A debounced version of the original function.
 */
export function debounce<T extends (...args: any[]) => void>(func: T, delay: number): T {
    let timeout: ReturnType<typeof setTimeout>;
    return function (...args: Parameters<T>) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), delay);
    } as T;
}
