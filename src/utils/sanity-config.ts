/* The site's Sanity project (docs/sanity.md): op.config.json's « sanity » (projectId, dataset, studioHost), written when
   OP System makes the site; the build's environment may override the project and the dataset (SANITY_PROJECT_ID,
   SANITY_DATASET). No project: the site reads its files. Public values: the key is never here. */
import { SANITY_DATASET, SANITY_PROJECT_ID } from "astro:env/server";
import config from "../../op.config.json";

type Sanity = { projectId?: string; dataset?: string; studioHost?: string };
const sanity: Sanity = (config as { sanity?: Sanity }).sanity ?? {};

export const PROJECT_ID: string = SANITY_PROJECT_ID || sanity.projectId || "";
export const DATASET: string = SANITY_DATASET || sanity.dataset || "production";
/** Where the client's Studio is: the marks of a preview point there. */
export const STUDIO_URL: string = sanity.studioHost ? `https://${sanity.studioHost}.sanity.studio` : "http://localhost:3333";
