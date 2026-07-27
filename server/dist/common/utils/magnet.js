export const OFFICIAL_TRACKERS = [
    'https://torrent.ubuntu.com/announce',
    'https://torrent.ubuntu.com/announce_stats',
    'http://torrent.ubuntu.com:6969/announce',
    'udp://tracker.opentrackr.org:1337/announce',
    'udp://open.stealth.si:80/announce',
    'udp://tracker.torrent.eu.org:451/announce',
    'udp://explodie.org:6969/announce',
    'wss://tracker.openwebtorrent.com',
    'wss://tracker.btorrent.xyz',
];
export const base32ToHex = (base32) => {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz234567';
    let bits = '';
    let hex = '';
    const clean = base32.toLowerCase().replace(/=/g, '');
    for (let i = 0; i < clean.length; i++) {
        const val = alphabet.indexOf(clean.charAt(i));
        if (val === -1)
            continue;
        bits += val.toString(2).padStart(5, '0');
    }
    for (let i = 0; i + 4 <= bits.length; i += 4) {
        const chunk = bits.substring(i, i + 4);
        hex += parseInt(chunk, 2).toString(16);
    }
    return hex;
};
export const parseMagnetURI = (magnetURI) => {
    if (!magnetURI || !magnetURI.startsWith('magnet:?')) {
        throw new Error('Invalid magnet URI string');
    }
    let infoHash = '';
    const btihMatch = magnetURI.match(/xt=urn:btih:([a-zA-Z0-9]+)/i);
    if (btihMatch && btihMatch[1]) {
        const rawHash = btihMatch[1].trim();
        if (rawHash.length === 40) {
            infoHash = rawHash.toLowerCase();
        }
        else if (rawHash.length === 32) {
            infoHash = base32ToHex(rawHash).toLowerCase();
        }
        else {
            infoHash = rawHash.toLowerCase();
        }
    }
    let name = 'Fetching Metadata...';
    const dnMatch = magnetURI.match(/dn=([^&]+)/i);
    if (dnMatch && dnMatch[1]) {
        try {
            name = decodeURIComponent(dnMatch[1]).replace(/\+/g, ' ');
        }
        catch {
            name = dnMatch[1];
        }
    }
    const trMatches = Array.from(magnetURI.matchAll(/tr=([^&]+)/gi));
    const extractedTrackers = trMatches.map((m) => {
        try {
            return decodeURIComponent(m[1]);
        }
        catch {
            return m[1];
        }
    });
    return {
        infoHash,
        name,
        trackers: Array.from(new Set([...extractedTrackers, ...OFFICIAL_TRACKERS])),
    };
};
export const enhanceMagnetURI = (rawMagnetURI) => {
    try {
        const parsed = parseMagnetURI(rawMagnetURI);
        if (!parsed.infoHash)
            return rawMagnetURI;
        let base = `magnet:?xt=urn:btih:${parsed.infoHash}`;
        if (parsed.name && parsed.name !== 'Fetching Metadata...') {
            base += `&dn=${encodeURIComponent(parsed.name)}`;
        }
        for (const tracker of parsed.trackers) {
            base += `&tr=${encodeURIComponent(tracker)}`;
        }
        return base;
    }
    catch {
        return rawMagnetURI;
    }
};
