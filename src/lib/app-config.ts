// Every client-specific value lives here: edit this file to rebrand the app.
// (Also update the seed rows in supabase/migrations/20261202180835_create_project_archive_schema_with_rls.sql.)

export const SHORT_NAME = "Premier Basement Waterproofing";
export const NAME_SUFFIX = "Project Uploader";
export const APP_NAME = `${SHORT_NAME} ${NAME_SUFFIX}`;
export const INDUSTRY = "Basement Waterproofing";
export const YEAR = "2026";
export const LOGO_URL =
  "https://www.premierbasementwaterproofingnj.com/wp-content/uploads/2025/11/pbw-logo-trimmed.png";
export const ADMIN_EMAIL = "admin@foxxr.com";

export const MEDIA_STORAGE_URL =
  "https://crm.foxxr.com/v2/location/dbrS4ZxLtYvjwTDP2eOj/media-storage";
export const GHL_LOCATION_ID = "dbrS4ZxLtYvjwTDP2eOj";
export const ROOT_FOLDER = "Projects";

// Browser-tab titles: "<Page> — <APP_NAME>"; the home page adds the industry.
export const pageTitle = (page: string) => `${page} — ${APP_NAME}`;
export const HOME_TITLE = `${APP_NAME} — ${INDUSTRY}`;

// Lower-case service wording used in sentences, e.g. "the basement waterproofing service you performed".
export const SERVICE_NOUN = "basement waterproofing";
export const META_DESCRIPTION = `Photos, videos, testimonials and tags from recently completed ${SERVICE_NOUN} work — organized in the sub-account media library.`;
export const OG_DESCRIPTION = `Photos, videos, testimonials and tags from recently completed ${SERVICE_NOUN} work.`;

export const HERO_HEADLINE = "Every basement we dry out,\non the record.";
export const HERO_ACCENT = "on the record.";
export const INTRO =
  "Before-and-after photos, videos, testimonials and tags from recently completed waterproofing jobs — organized in folders in the sub-account media library.";

export const FOOTER_COPYRIGHT = `© ${YEAR} ${SHORT_NAME} - ${NAME_SUFFIX}`;

// Form placeholders (basement-waterproofing niche)
export const JOB_NAME_PLACE = "e.g. Interior drainage & sump pump — Thompson residence";
// Default Services list, used until someone saves one in Settings → Services & tags.
export const SERVICE_SUGGESTIONS = [
  "Complete Basement Waterproofing",
  "Sump Pump Installation",
  "Basement Dehumidification",
  "Crawlspace Dehumidification",
  "Basement Vapor Barriers",
  "Crawlspace Vapor Barriers",
  "Foundation Repair",
  "Drainage Systems",
];
// Placeholders in Settings → Services & tags.
export const SERVICE_EXAMPLE = "e.g. Sump Pump Installation";
export const TAG_EXAMPLE = "e.g. basement leak";
export const CITY_PLACE = "e.g. Morristown, NJ";
export const DESC_PLACE =
  "e.g. Installed an interior perimeter drain along the north and east walls, added a sump pump with battery backup, and sealed the wall cracks.";
export const TESTIMONIAL_PLACE =
  'e.g. "Our basement stayed bone-dry through the last big storm — first time in years." — R. Thompson';
