/* The site's Sanity project as its op.config.json says it (« sanity »: projectId, dataset, studioHost), and its name.
   The environment may override the project and the dataset (SANITY_STUDIO_PROJECT_ID, SANITY_STUDIO_DATASET). */
import config from "../op.config.json" with { type: "json" };

type Sanity = { projectId?: string; dataset?: string; studioHost?: string };
const sanity: Sanity = (config as { sanity?: Sanity }).sanity ?? {};

export const PROJECT_ID = process.env.SANITY_STUDIO_PROJECT_ID || sanity.projectId || "";
export const DATASET = process.env.SANITY_STUDIO_DATASET || sanity.dataset || "production";
export const STUDIO_HOST = sanity.studioHost || "";
/** The Studio's title: the client's name, else the site's. */
export const TITLE = (config as { client?: string }).client || (config as { name?: string }).name || "Site";
/** A name of letters, digits and dashes (Sanity's workspace name). */
export const NAME = String((config as { id?: string }).id || "site").replace(/[^a-z0-9-]/gi, "-").toLowerCase();
/** Where the Studio's preview opens the site: its staging under OP's address (op.config.json's « staging »), else the
 *  staging run on this machine. */
export const PREVIEW_URL =
  process.env.SANITY_STUDIO_PREVIEW_URL ||
  ((config as { staging?: string }).staging ? `https://${String((config as { staging?: string }).staging).replace(/^https?:\/\//, "")}` : "http://localhost:4321");
