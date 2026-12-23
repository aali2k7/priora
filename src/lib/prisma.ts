import dns from "node:dns";
import net from "node:net";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

function getNormalizedDatabaseUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    const sslmode = parsed.searchParams.get("sslmode");
    if (sslmode && ["require", "prefer", "verify-ca"].includes(sslmode)) {
      if (!parsed.searchParams.has("uselibpqcompat")) {
        parsed.searchParams.set("uselibpqcompat", "true");
        return parsed.toString();
      }
    }
  } catch {
    if (
      rawUrl.includes("sslmode=require") &&
      !rawUrl.includes("uselibpqcompat")
    ) {
      const sep = rawUrl.includes("?") ? "&" : "?";
      return `${rawUrl}${sep}uselibpqcompat=true`;
    }
  }
  return rawUrl;
}

const fallbackResolver = new dns.Resolver();
fallbackResolver.setServers(["8.8.8.8", "1.1.1.1"]);

type LookupCb = (
  err: NodeJS.ErrnoException | null,
  address: string | dns.LookupAddress[],
  family?: number
) => void;

/**
 * Resolves database hostnames via OS DNS first, falling back to public DNS
 * (8.8.8.8 / 1.1.1.1) if the local router/ISP DNS refuses *.neon.tech lookups.
 */
function resilientLookup(
  hostname: string,
  options: dns.LookupOptions | LookupCb,
  callback?: LookupCb
) {
  const cb: LookupCb = typeof options === "function" ? options : callback!;
  const opts: dns.LookupOptions = typeof options === "function" ? {} : options;

  dns.lookup(hostname, opts, (err, address, family) => {
    if (!err) {
      return cb(null, address, family);
    }
    fallbackResolver.resolve4(hostname, (rErr, addrs) => {
      if (rErr || !addrs || addrs.length === 0) {
        return cb(err, "", 4);
      }
      if (opts.all) {
        return cb(
          null,
          addrs.map((a) => ({ address: a, family: 4 })),
          4
        );
      }
      return cb(null, addrs[0], 4);
    });
  });
}

function createResilientStream(): net.Socket {
  const sock = new net.Socket();
  const origConnect = sock.connect.bind(sock);

  sock.connect = ((...args: unknown[]) => {
    const first = args[0];
    if (typeof first === "object" && first !== null) {
      return origConnect(
        {
          ...(first as net.TcpNetConnectOpts),
          lookup: resilientLookup as unknown as net.LookupFunction,
        },
        args[1] as (() => void) | undefined
      );
    }
    const port = first as number;
    const host = typeof args[1] === "string" ? args[1] : undefined;
    const cb =
      typeof args[1] === "function"
        ? (args[1] as () => void)
        : (args[2] as (() => void) | undefined);
    return origConnect(
      { port, host, lookup: resilientLookup as unknown as net.LookupFunction },
      cb
    );
  }) as typeof sock.connect;

  return sock;
}

const connectionString = getNormalizedDatabaseUrl(process.env.DATABASE_URL);

const globalForPrisma = globalThis as unknown as {
  prismaResilient: PrismaClient | undefined;
};

function createPrismaClient() {
  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 15000,
    stream: createResilientStream,
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prismaResilient ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaResilient = prisma;
}
