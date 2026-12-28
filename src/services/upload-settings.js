import { z } from 'zod';

const timestamp = z.iso.datetime({ offset: true })
  .refine(value => Number.isFinite(Date.parse(value)), 'Invalid timestamp');
const language = z.string().trim().refine(value => {
  try {
    return Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}, 'Expected a language tag such as en or pt-BR');

export const uploadSettings = {
  made_for_kids: z.boolean().optional(),
  category_id: z.string().regex(/^[1-9]\d*$/).optional(),
  notify_subscribers: z.boolean().optional(),
  publish_at: timestamp.optional().describe('Future timestamp with timezone. Requires private visibility and schedules public release.'),
  default_language: language.optional().describe('Language of the title and description'),
  default_audio_language: language.optional(),
  license: z.enum(['youtube', 'creativeCommon']).optional(),
  embeddable: z.boolean().optional(),
  public_stats_viewable: z.boolean().optional().describe('Extended watch page statistics'),
  paid_product_placement: z.boolean().optional(),
  recording_date: timestamp.optional(),
  playlist_id: z.string().trim().regex(/^[\w-]+$/).optional().describe('Add after upload. Requires playlist write permission.')
};

const schema = z.object(uploadSettings);

export function settingsMetadata(params) {
  return Object.fromEntries(Object.keys(uploadSettings)
    .filter(key => params[key] !== undefined)
    .map(key => [`youtube_${key}`, params[key]]));
}

export function cliSettings(args) {
  const params = {};
  for (const key of Object.keys(uploadSettings)) {
    const value = args[key.replaceAll('_', '-')];
    if (value === undefined) continue;
    const isBoolean = uploadSettings[key].unwrap() instanceof z.ZodBoolean;
    params[key] = isBoolean && ['true', 'false'].includes(value) ? value === 'true' : value;
  }
  return settingsMetadata(params);
}

export function readUploadSettings(metadata = {}, privacyStatus) {
  const settings = schema.parse(Object.fromEntries(Object.keys(uploadSettings)
    .map(key => [key, metadata[`youtube_${key}`]])));
  if (settings.publish_at) {
    if (privacyStatus !== 'private') throw new Error('publish_at requires private visibility');
    if (Date.parse(settings.publish_at) <= Date.now()) throw new Error('publish_at must be in the future');
  }
  return settings;
}
