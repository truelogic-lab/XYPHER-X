import { requireGroupAdmin } from '../lib/group-guard.js';

export default {
  execute: async ({ sock, m, from, args }) => {
    const metadata = await requireGroupAdmin(sock, m, from);
    if (!metadata) return;

    const target =
      m.message?.extendedTextMessage?.contextInfo?.participant ||
      (args[0] ? args[0].replace(/\D/g, '') + '@s.whatsapp.net' : null);

    if (!target) {
      return sock.sendMessage(from, {
        text: '❌ Tag someone or provide a phone number.'
      }, { quoted: m });
    }

    const number = target.split('@')[0].split(':')[0];

    if (!/^\d{10,15}$/.test(number)) {
      return sock.sendMessage(from, {
        text: '❌ Invalid phone number.'
      }, { quoted: m });
    }

    try {
      const result = await sock.groupParticipantsUpdate(
        from,
        [target],
        'add'
      );

      if (result?.[0]?.status === '403') {
        return sock.sendMessage(from, {
          text: `❌ @${number} cannot be added because of their privacy settings.`,
          mentions: [target]
        }, { quoted: m });
      }

      await sock.sendMessage(from, {
        text: `✅ Add request processed for @${number}.`,
        mentions: [target]
      }, { quoted: m });
    } catch (error) {
      console.error('[ADD]', error.message);
      await sock.sendMessage(from, {
        text: '❌ Failed to add this member.'
      }, { quoted: m });
    }
  }
};
