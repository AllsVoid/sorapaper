/// <reference types="mdast-util-to-hast" />

declare module "aplayer" {
  export default class APlayer {
    constructor(options: Record<string, unknown>);
    audio: HTMLAudioElement;
    on(event: "listswitch" | "playing", callback: () => void): void;
    play(): void;
    pause(): void;
    destroy(): void;
  }
}
