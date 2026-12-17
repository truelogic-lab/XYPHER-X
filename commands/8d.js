import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';

const execFileAsync = promisify(execFile);
const MAX_AUDIO_SIZE = 15 * 1024 * 1024;

export default {
  execute: async ({ sock, m, from }) => {
    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    if (!quoted?.audioMessage && !quoted?.voiceMessage) {
      return sock.sendMessage(from, {
        text: '❌ Reply to an audio message.'
      }, { quoted: m });
    }

    let dir;

    try {
      const buffer = await downloadMediaMessage(
        { message: quoted, key: m.key },
        'buffer',
        {},
        {}
      );

      if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error('Empty audio file');
      }

      if (buffer.length > MAX_AUDIO_SIZE) {
        return sock.sendMessage(from, {
          text: '❌ Audio is too large. Maximum size is 15 MB.'
        }, { quoted: m });
      }

      dir = await fs.mkdtemp(path.join(os.tmpdir(), 'xypher-8d-'));
      const input = path.join(dir, 'input.audio');
      const output = path.join(dir, `${crypto.randomUUID()}.mp3`);

      await fs.writeFile(input, buffer, { flag: 'wx' });

      await execFileAsync('ffmpeg', [
        '-nostdin',
        '-hide_banner',
        '-loglevel', 'error',
        '-y',
        '-i', input,
        '-af', 'apulsator=hz=0.125',
        '-vn',
        output
      ], { timeout: 60000, maxBuffer: 1024 * 1024 });

      const result = await fs.readFile(output);

      await sock.sendMessage(from, {
        audio: result,
        mimetype: 'audio/mpeg'
      }, { quoted: m });

    } catch (error) {
      console.error('[8D AUDIO]', error.message);
      await sock.sendMessage(from, {
        text: '❌ Audio processing failed. Check that FFmpeg is installed.'
      }, { quoted: m });
    } finally {
      if (dir) await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }
};
