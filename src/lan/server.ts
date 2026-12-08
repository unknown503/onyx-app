import * as Network from 'expo-network';
import TcpSocket from 'react-native-tcp-socket';

export const MAX_BODY_BYTES = 5 * 1024 * 1024;
const PORTS = [8080, 8081, 8082, 8083, 8084, 8085, 8086, 8087, 8088, 8089];
const MAX_HEADER_BYTES = 16 * 1024;
const SOCKET_TIMEOUT_MS = 15000;

export type HttpRequest = {
  method: string;
  path: string;
  headers: Record<string, string>;
  body: string;
  remoteAddress: string;
};

export type HttpResponse = {
  status: number;
  headers?: Record<string, string>;
  body?: string;
};

export type RequestHandler = (request: HttpRequest) => Promise<HttpResponse> | HttpResponse;

export type LanServerInfo = { ip: string; port: number };

type Server = ReturnType<typeof TcpSocket.createServer>;
type Socket = InstanceType<typeof TcpSocket.Socket>;

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  413: 'Payload Too Large',
  429: 'Too Many Requests',
  431: 'Request Header Fields Too Large',
  500: 'Internal Server Error',
};

let server: Server | null = null;
const sockets = new Set<Socket>();

export function isRunning(): boolean {
  return server !== null;
}

export function isPrivateIPv4(address: string | undefined): boolean {
  if (!address) {
    return false;
  }
  const parts = address.replace(/^::ffff:/, '').split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }
  const [a, b] = parts;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

function concat(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function findHeaderEnd(bytes: Uint8Array): number {
  for (let i = 0; i + 3 < bytes.length; i += 1) {
    if (bytes[i] === 13 && bytes[i + 1] === 10 && bytes[i + 2] === 13 && bytes[i + 3] === 10) {
      return i;
    }
  }
  return -1;
}

function send(socket: Socket, response: HttpResponse) {
  const body = response.body ?? '';
  const headers: Record<string, string> = {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...response.headers,
    'Content-Length': String(new TextEncoder().encode(body).length),
    Connection: 'close',
  };
  const head = Object.entries(headers)
    .map(([name, value]) => `${name}: ${value}\r\n`)
    .join('');
  const text = `HTTP/1.1 ${response.status} ${STATUS_TEXT[response.status] ?? 'Status'}\r\n${head}\r\n${body}`;
  // end() only once the async native write has finished, or the socket closes mid-write.
  socket.write(text, 'utf8', () => socket.end());
}

function fail(socket: Socket, status: number) {
  send(socket, { status, body: STATUS_TEXT[status] });
}

function handleConnection(socket: Socket, handler: RequestHandler) {
  if (!isPrivateIPv4(socket.remoteAddress)) {
    socket.destroy();
    return;
  }
  sockets.add(socket);
  socket.on('close', () => sockets.delete(socket));
  socket.on('error', () => socket.destroy());
  socket.setTimeout(SOCKET_TIMEOUT_MS, () => socket.destroy());

  const remoteAddress = socket.remoteAddress ?? '';
  let chunks: Uint8Array[] = [];
  let received = 0;
  let headerEnd = -1;
  let bodyStart = 0;
  let contentLength = 0;
  let method = '';
  let path = '';
  let headers: Record<string, string> = {};
  let handled = false;

  async function dispatch(body: string) {
    try {
      send(socket, await handler({ method, path, headers, body, remoteAddress }));
    } catch {
      fail(socket, 500);
    }
  }

  function parseHead(headBytes: Uint8Array): boolean {
    const lines = new TextDecoder().decode(headBytes).split('\r\n');
    const [requestMethod, target, version] = (lines[0] ?? '').split(' ');
    if (!requestMethod || !target || !version?.startsWith('HTTP/')) {
      fail(socket, 400);
      return false;
    }
    method = requestMethod.toUpperCase();
    path = target.split('?')[0];
    headers = {};
    for (const line of lines.slice(1)) {
      const colon = line.indexOf(':');
      if (colon > 0) {
        headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
      }
    }
    if (headers['transfer-encoding']) {
      fail(socket, 400);
      return false;
    }
    contentLength = headers['content-length'] ? Number(headers['content-length']) : 0;
    if (!Number.isInteger(contentLength) || contentLength < 0) {
      fail(socket, 400);
      return false;
    }
    if (contentLength > MAX_BODY_BYTES) {
      fail(socket, 413);
      return false;
    }
    return true;
  }

  socket.on('data', (data: string | Uint8Array) => {
    if (handled) {
      return;
    }
    const chunk = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    chunks.push(chunk);
    received += chunk.length;

    if (headerEnd < 0) {
      if (received > MAX_HEADER_BYTES + MAX_BODY_BYTES) {
        handled = true;
        fail(socket, 431);
        return;
      }
      const all = concat(chunks, received);
      headerEnd = findHeaderEnd(all);
      if (headerEnd < 0) {
        if (received > MAX_HEADER_BYTES) {
          handled = true;
          fail(socket, 431);
        } else {
          chunks = [all];
        }
        return;
      }
      if (headerEnd > MAX_HEADER_BYTES) {
        handled = true;
        fail(socket, 431);
        return;
      }
      if (!parseHead(all.subarray(0, headerEnd))) {
        handled = true;
        return;
      }
      bodyStart = headerEnd + 4;
      chunks = [all];
    }

    if (received - bodyStart >= contentLength) {
      handled = true;
      const all = concat(chunks, received);
      void dispatch(new TextDecoder().decode(all.subarray(bodyStart, bodyStart + contentLength)));
    }
  });
}

async function listenOn(port: number, handler: RequestHandler): Promise<Server> {
  return new Promise((resolve, reject) => {
    const candidate = TcpSocket.createServer((socket) => handleConnection(socket, handler));
    candidate.on('error', (error) => {
      candidate.close();
      reject(error);
    });
    candidate.listen({ port, host: '0.0.0.0' }, () => resolve(candidate));
  });
}

export async function startServer(handler: RequestHandler): Promise<LanServerInfo> {
  if (server) {
    throw new Error('Sharing is already running.');
  }
  const ip = await Network.getIpAddressAsync();
  if (!isPrivateIPv4(ip)) {
    throw new Error('Connect to Wi-Fi to share notes.');
  }
  for (const port of PORTS) {
    try {
      server = await listenOn(port, handler);
      return { ip, port };
    } catch {
      // Port busy: try the next one.
    }
  }
  throw new Error('No free port available for sharing.');
}

export async function stopServer(): Promise<void> {
  const running = server;
  server = null;
  for (const socket of sockets) {
    socket.destroy();
  }
  sockets.clear();
  if (running) {
    await new Promise<void>((resolve) => {
      running.close(() => resolve());
    });
  }
}
