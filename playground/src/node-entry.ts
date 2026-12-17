// The same run, for Node: what the build makes the first state with, and what the tests hold the page against.
import { loadProject, outside } from "../../packages/cli/src/react/read-props";

export { main } from "../../packages/cli/src/cli";
export { FOCUSED, renderLooks } from "../../packages/cli/src/react/render";
export { bundleForStage, reactForStage } from "./bundle";
export { perform } from "./engine";
export { LIBRARY } from "./page/library";
export { change, emptyFigma, linkTo } from "./standin";
/** Every file the compiler reads for a project that is not the project's own. */
export const libraryOf = (root: string): string[] => {
  const { program } = loadProject(root, "tsconfig.json");
  return program.getSourceFiles().filter((file) => outside(program, file)).map((file) => file.fileName);
};
