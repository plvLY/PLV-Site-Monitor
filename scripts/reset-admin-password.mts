import { Pool } from "pg";
import { hashPassword } from "../netlify/functions/_shared/admin-auth/password.ts";

const ADMIN_ID = 1;

function validateArguments(): string {
  const args = process.argv.slice(2);

  if (args.length !== 1) {
    throw new Error("USAGE: npx tsx scripts/reset-admin-password.mts <new-password>");
  }

  const password = args[0];

  const passwordBytes = Buffer.byteLength(password, "utf8");

  if (passwordBytes < 12 || passwordBytes > 1024) {
    throw new Error("密码长度必须在 12 到 1024 字节之间（UTF-8）。");
  }

  return password;
}

async function main(): Promise<void> {
  const password = validateArguments();

  const envPath = new URL("../.env", import.meta.url);
  const fs = await import("node:fs");
  const envFile = fs.readFileSync(envPath, "utf8");

  const dotenv = await import("dotenv");
  const parsed = dotenv.parse(envFile);

  if (!parsed.DATABASE_URL) {
    throw new Error(".env 中缺少 DATABASE_URL。");
  }

  const databaseUrl = new URL(parsed.DATABASE_URL);

  if (
    !["localhost", "127.0.0.1", "::1"].includes(databaseUrl.hostname) ||
    Number(databaseUrl.port) !== 5433
  ) {
    throw new Error("仅允许连接本地开发数据库（localhost:5433）。");
  }

  const pool = new Pool({
    connectionString: parsed.DATABASE_URL,
    connectionTimeoutMillis: 5000,
    max: 1,
    application_name: "plv-site-monitor-admin-password-reset",
  });

  let client;

  try {
    client = await pool.connect();

    const passwordHash = await hashPassword(password);

    const result = await client.query(
      `
        UPDATE public.admin_users
        SET password_hash = $1,
            password_changed_at = NOW(),
            updated_at = NOW()
        WHERE id = $2
        RETURNING id, username
      `,
      [passwordHash, ADMIN_ID],
    );

    if (result.rowCount === 0) {
      throw new Error("未找到 id=1 的管理员账户，请先初始化管理员账户。");
    }

    const { id, username } = result.rows[0];

    console.log(`管理员密码重置成功：`);
    console.log(`  账户 ID: ${id}`);
    console.log(`  用户名: ${username}`);
    console.log(`  新密码: ${password}`);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`密码重置失败：${message}`);
  process.exitCode = 1;
});
