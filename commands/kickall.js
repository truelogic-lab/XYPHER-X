import { requireGroupAdmin } from '../lib/group-guard.js';

export default {
  execute: async ({ sock, m, from }) => {
    const metadata = await requireGroupAdmin(sock, m, from);
    if (!metadata) return;

    const botNumber = sock.user.id.split('@')[0].split(':')[0];

    const toKick = metadata.participants.filter(p => {
      const ids = [p.id, p.lid, p.phoneNumber].filter(Boolean);
      const isBot = ids.some(id =>
        id.split('@')[0].split(':')[0] === botNumber
      );

      return !isBot && !p.admin;
    });

    if (!toKick.length) {
      return sock.sendMessage(from, {
        text: '❌ No removable members found.'
      }, { quoted: m });
    }

    await sock.sendMessage(from, {
      text: `⚠️ Starting removal of ${toKick.length} ordinary members.`
    }, { quoted: m });

    let removed = 0;
    let failed = 0;

    for (const participant of toKick) {
      try {
        await sock.groupParticipantsUpdate(
          from,
          [participant.id],
          'remove'
        );
        removed++;
      } catch {
        failed++;
      }

      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    await sock.sendMessage(from, {
      text: `✅ Finished.\nRemoved: ${removed}\nFailed: ${failed}`
    });
  }
};
