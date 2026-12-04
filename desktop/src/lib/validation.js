function parseIPv4(value) {
  const parts = String(value ?? '').split('.');
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255 || String(Number(part)) !== part)) return null;
  return parts.map(Number);
}

export function validateHost(value) {
  const host = String(value ?? '').trim();
  if (!host || host.length > 253 || /[\s/:\\]/.test(host)) return false;
  if (/^[0-9.]+$/.test(host)) return parseIPv4(host) !== null;
  const labels = host.replace(/\.$/, '').split('.');
  return labels.every((label) => label.length > 0 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label));
}

export function validateTvHost(value) {
  const parts = parseIPv4(String(value ?? ''));
  if (!parts) return false;
  const [a, b] = parts;
  return a === 10
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168)
    || (a === 169 && b === 254);
}

export const REMOTE_KEYS = Object.freeze({
  up: 'KEY_UP', down: 'KEY_DOWN', left: 'KEY_LEFT', right: 'KEY_RIGHT',
  ok: 'KEY_ENTER', back: 'KEY_RETURN', exit: 'KEY_EXIT', home: 'KEY_HOME',
  menu: 'KEY_MENU', source: 'KEY_SOURCE', guide: 'KEY_GUIDE', info: 'KEY_INFO',
  volUp: 'KEY_VOLUP', volDown: 'KEY_VOLDOWN', mute: 'KEY_MUTE',
  chUp: 'KEY_CHUP', chDown: 'KEY_CHDOWN', power: 'KEY_POWER',
  play: 'KEY_PLAY', pause: 'KEY_PAUSE', stop: 'KEY_STOP', rewind: 'KEY_REWIND', forward: 'KEY_FF'
});

export const ALLOWED_REMOTE_CODES = new Set(Object.values(REMOTE_KEYS));

export function createRemoteCommand(key) {
  if (!ALLOWED_REMOTE_CODES.has(key)) throw new Error('Unsupported remote key');
  return {
    method: 'ms.remote.control',
    params: {
      Cmd: 'Click',
      DataOfCmd: key,
      Option: 'false',
      TypeOfRemote: 'SendRemoteKey'
    }
  };
}

export function parseSdbDevices(output) {
  return String(output ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    .filter((line) => !/^List of devices/i.test(line) && !/^Total devices/i.test(line))
    .map((line) => {
      const [serial, state, ...description] = line.split(/\s+/);
      if (!serial || !state) return null;
      return { serial, state, description: description.join(' ') };
    }).filter(Boolean);
}

export function validateSdbSerial(value) {
  const serial = String(value ?? '');
  const match = /^(\d{1,3}(?:\.\d{1,3}){3}):26101$/.exec(serial);
  return Boolean(match && validateTvHost(match[1]));
}

export function validateAppId(value) {
  return /^[A-Za-z0-9_-]{3,80}\.[A-Za-z0-9_-]{3,80}$/.test(String(value ?? '').trim());
}
