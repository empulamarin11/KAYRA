const VALID_TYPES = ['need_to_talk', 'accompany_route', 'voice_note', 'video_message'];

export function crearSolicitudCuidado({ type = 'need_to_talk', note = '', transcript = '' } = {}) {
  const safeType = VALID_TYPES.includes(type) ? type : 'need_to_talk';
  return {
    id: `req-${Date.now()}`,
    type: safeType,
    status: 'pending',
    note: String(note || '').trim(),
    transcript: String(transcript || '').trim(),
    created_at: new Date().toISOString(),
  };
}