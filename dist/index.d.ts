export type Mode = 'solid' | 'linear' | 'radial' | 'free';
export interface GradientOptions {
    type: 'linear' | 'radial';
    stops: {
        color: string;
        pos: number;
    }[];
    angle?: number;
    ratio?: number;
}
export interface Value {
    type: Mode;
    css: string;
    hex: string;
}
export interface Options {
    color?: string;
    gradient?: GradientOptions;
    onChange?: (value: Value) => void;
}
export interface Editor {
    getValue(): Value;
    setColor(hex: string): void;
    setGradient(config: GradientOptions): void;
    destroy(): void;
}
export declare function create(target: HTMLElement | string, options?: Options): Editor;
