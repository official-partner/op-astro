import { defineCliConfig } from "sanity/cli";
import { DATASET, PROJECT_ID, STUDIO_HOST } from "./site";

export default defineCliConfig({
  api: { projectId: PROJECT_ID, dataset: DATASET },
  // the Studio's address, https://<studioHost>.sanity.studio (`npm run deploy`): op.config.json's « sanity.studioHost »
  ...(STUDIO_HOST ? { studioHost: STUDIO_HOST } : {}),
});
