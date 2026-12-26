import type { LooseScene } from "src/types/internal/LooseScene";
import type { Scene } from "src/types/Scene";

/**
 * Inside, a schema is something that only its reader can read, so nothing there can say what comes out. Outside, the type of the schema says it. This is the one place where the two meet, and the reader stands for it: nothing leaves a scene that it has not checked.
 */
export function toScene(scene: LooseScene): Scene;

export function toScene(scene: unknown) {
  return scene;
}
