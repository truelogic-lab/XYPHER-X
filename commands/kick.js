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
        text: '❌ Tag someone or provide their number.'
      }, { quoted: m });
    }

    const number = target.split('@')[0].split(':')[0];

    const participant = metadata.participants.find(p => {
      const ids = [p.id, p.lid, p.phoneNumber].filter(Boolean);
      return ids.some(id =>
        id === target || id.split('@')[0].split(':')[0] === number
      );
    });

    if (!participant) {
      return sock.sendMessage(from, {
        text: '❌ That member was not found in this group.'
      }, { quoted: m });
    }

    if (participant.admin) {
      return sock.sendMessage(from, {
        text: '❌ You cannot kick a group admin or creator.'
      }, { quoted: m });
    }

    try {
      await sock.groupParticipantsUpdate(from, [participant.id], 'remove');

      await sock.sendMessage(from, {
        text: `✅ Kicked @${number} from the group.`,
        mentions: [participant.id]
      }, { quoted: m });
    } catch (error) {
      console.error('[KICK]', error.message);
      await sock.sendMessage(from, {
        text: '❌ Failed to remove that member. Check the bot permissions.'
      }, { quoted: m });
    }
  }
};
