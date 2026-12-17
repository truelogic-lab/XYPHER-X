export async function requireGroupAdmin(sock, m, from) {
  if (!from?.endsWith('@g.us')) {
    await sock.sendMessage(from, {
      text: '❌ This command is only available in groups.'
    }, { quoted: m });
    return null;
  }

  try {
    const metadata = await sock.groupMetadata(from);
    const sender = m.key.participant || sock.user.id;

    const senderNumber = sender.split('@')[0].split(':')[0];

    const senderParticipant = metadata.participants.find(p => {
      const ids = [p.id, p.lid, p.phoneNumber].filter(Boolean);
      return ids.some(id =>
        id === sender ||
        id.split('@')[0].split(':')[0] === senderNumber
      );
    });

    if (!senderParticipant?.admin) {
      await sock.sendMessage(from, {
        text: '❌ Only group admins can use this command.'
      }, { quoted: m });
      return null;
    }

    const botNumber = sock.user.id.split('@')[0].split(':')[0];

    const botParticipant = metadata.participants.find(p => {
      const ids = [p.id, p.lid, p.phoneNumber].filter(Boolean);
      return ids.some(id =>
        id.split('@')[0].split(':')[0] === botNumber
      );
    });

    if (!botParticipant?.admin) {
      await sock.sendMessage(from, {
        text: '❌ The bot must be a group admin first.'
      }, { quoted: m });
      return null;
    }

    return metadata;
  } catch (error) {
    console.error('[GROUP GUARD]', error.message);
    await sock.sendMessage(from, {
      text: '❌ Could not verify group permissions.'
    }, { quoted: m });
    return null;
  }
}
