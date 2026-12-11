// Every client-specific value lives here: edit this file to rebrand the app.
// (Also update the seed rows in supabase/migrations/20261202180835_create_project_archive_schema_with_rls.sql.)

export const APP_NAME = "H2O Detections' Project Archive";
export const SHORT_NAME = "H2O Detections";
export const NAME_SUFFIX = " Project Archive";
export const INDUSTRY = "Leak Detection";
export const YEAR = "2026";
export const LOGO_URL =
  "https://files.leadconnectorhq.com/file/6b0d8ca0fe663b28164c8dff/h2o-detections-horizontal-logo-260x.webp";
export const ADMIN_EMAIL = "admin@foxxr.com";

export const MEDIA_STORAGE_URL =
  "https://crm.foxxr.com/v2/location/dbrS4ZxLtYvjwTDP2eOj/media-storage";
export const GHL_LOCATION_ID = "dbrS4ZxLtYvjwTDP2eOj";
export const ROOT_FOLDER = "Projects";

// Browser-tab titles: "<Page> — <APP_NAME>"; the home page adds the industry.
export const pageTitle = (page: string) => `${page} — ${APP_NAME}`;
export const HOME_TITLE = `${APP_NAME} — ${INDUSTRY}`;

// Lower-case service wording used in sentences, e.g. "the leak detection service you performed".
export const SERVICE_NOUN = "leak detection";
export const META_DESCRIPTION = `Photos, videos, testimonials and tags from recently completed ${SERVICE_NOUN} work — organized in the sub-account media library.`;
export const OG_DESCRIPTION = `Photos, videos, testimonials and tags from recently completed ${SERVICE_NOUN} work.`;

export const HERO_HEADLINE = "Every leak we find,\non the record.";
export const HERO_ACCENT = "on the record.";
export const INTRO =
  "Photos, videos, testimonials and tags from recently completed work — organized in folders in the sub-account media library.";

export const FOOTER_COPYRIGHT = `© ${YEAR} ${SHORT_NAME} — ${NAME_SUFFIX}`;

// Form placeholders (leak-detection niche)
export const JOB_NAME_PLACE = "e.g. Slab leak detection — Henderson residence";
// Default Services list, used until someone saves one in Settings → Services & tags.
export const SERVICE_SUGGESTIONS = [
  "Slab leak detection",
  "Pool & spa leak detection",
  "Underground line tracing",
  "Irrigation leak detection",
  "Acoustic leak inspection",
  "Moisture & humidity survey",
];
// Placeholders in Settings → Services & tags.
export const SERVICE_EXAMPLE = "e.g. Slab leak detection";
export const TAG_EXAMPLE = "e.g. slab leak";
export const CITY_PLACE = "e.g. St. Petersburg, FL";
export const DESC_PLACE =
  "e.g. Performed acoustic listening along the slab, traced the leak to the master bath supply line, marked the spot for the plumber.";
export const TESTIMONIAL_PLACE =
  'e.g. "Found the leak in under an hour and saved us from tearing up the whole floor." — M. Henderson';
