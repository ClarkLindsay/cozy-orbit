// The desk fetches addresses that came from outside (a feed, a web page), and this server may be reachable from the
// internet: every connection of this process goes to a public address, never into the home network. It is checked where
// the connection is made, so that a redirect or a name that points to a private address doesn't get past it.
'use strict';
const net = require('net');
const dns = require('dns');

const closed = new net.BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
  ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) closed.addSubnet(a, n, 'ipv4');
const isPublic = (ip) => (net.isIPv4(ip) ? !closed.check(ip) : /^[23]/.test(ip) && !/^(2002|2001:0{0,4}):/i.test(ip));   // IPv6: only the public range, no tunnels to IPv4

// names that may be local all the same (the tests' own site): DESK_LOCAL=name,name
const local = new Set((process.env.DESK_LOCAL || '').split(',').map((s) => s.trim()).filter(Boolean));
const refuse = (host) => Object.assign(new Error('not a public address: ' + host), { code: 'ECONNREFUSED' });
const OWN = Symbol('bookorbit');

function lookup(host, opts, cb) {
  dns.lookup(host, { ...opts, all: true }, (err, list) => {
    if (err) return cb(err);
    const ok = local.has(host) ? list : list.filter((a) => isPublic(a.address));
    if (!ok.length) return cb(refuse(host));
    if (opts.all) cb(null, ok); else cb(null, ok[0].address, ok[0].family);
  });
}

const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const o = Array.isArray(args[0]) ? args[0][0] : args[0];
  if (o && typeof o === 'object' && o[OWN]) return connect.apply(this, args);
  const host = o && typeof o === 'object' && !o.path ? String(o.host || 'localhost') : null;
  if (!host || (net.isIP(host) && !isPublic(host))) {
    process.nextTick(() => this.destroy(refuse(host || 'a local address')));
    return this;
  }
  o.lookup = lookup;
  return connect.apply(this, args);
};

module.exports = { OWN, isPublic };
