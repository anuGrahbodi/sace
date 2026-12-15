import os from 'os';

const VIRTUAL_NAME_PATTERNS = [
  /vethernet/i,
  /wsl/i,
  /hyper-v/i,
  /virtualbox/i,
  /vbox/i,
  /vmware/i,
  /docker/i,
  /loopback/i,
  /tailscale/i,
  /zerotier/i,
  /hamachi/i,
  /radmin/i,
  /bluetooth/i,
  /npcap/i,
  /nordlynx/i,
  /wireguard/i,
  /tun\d*/i,
  /tap\d*/i,
  /utun/i,
  /bridge/i,
];

const PREFERRED_NAME_PATTERNS = [
  /wi-?fi/i,
  /wlan/i,
  /wireless/i,
  /ethernet/i,
  /^en\d+$/i,
  /^eth\d+$/i,
];

function isPrivateLanIp(ip) {
  if (ip.startsWith('192.168.')) return true;
  if (ip.startsWith('10.')) return true;
  if (ip.startsWith('172.')) {
    const secondOctet = Number(ip.split('.')[1]);
    return secondOctet >= 16 && secondOctet <= 31;
  }
  return false;
}

function scoreInterface(name, address) {
  let score = 0;

  if (address.startsWith('169.254.')) {
    score -= 100;
  }
  if (isPrivateLanIp(address)) {
    score += 30;
  }
  if (address.startsWith('192.168.')) {
    score += 15;
  }

  const isVirtual = VIRTUAL_NAME_PATTERNS.some((re) => re.test(name));
  if (isVirtual) {
    score -= 60;
  }

  const isPreferred = PREFERRED_NAME_PATTERNS.some((re) => re.test(name));
  if (isPreferred && !isVirtual) {
    score += 40;
  }
  if (/wi-?fi|wlan|wireless/i.test(name) && !isVirtual) {
    score += 15;
  }

  return { score, isVirtual };
}

export function getLanNetworkInfo() {
  const raw = os.networkInterfaces();
  const interfaces = [];

  for (const [name, entries] of Object.entries(raw)) {
    if (!entries) continue;
    for (const entry of entries) {
      const isIPv4 = entry.family === 'IPv4' || entry.family === 4;
      if (!isIPv4 || entry.internal) continue;

      const { score, isVirtual } = scoreInterface(name, entry.address);
      interfaces.push({
        name,
        address: entry.address,
        netmask: entry.netmask,
        isVirtual,
        score,
      });
    }
  }

  interfaces.sort((a, b) => b.score - a.score);

  const primaryIp = interfaces.length > 0 ? interfaces[0].address : '127.0.0.1';

  return {
    primaryIp,
    interfaces: interfaces.map(({ name, address, isVirtual }) => ({
      name,
      address,
      isVirtual,
    })),
  };
}
