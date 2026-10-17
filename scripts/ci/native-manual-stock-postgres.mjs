// CI-only fresh native PG17 manual/mixed-writer mechanics. Import is inert: no child,
// connection or SQL execution. Owner/test.user positives are SYNTHETIC, never
// original-human/session/native business authority or global no-oversell proof.
// Auth/business deletion, all-writer/phantom/multi-item/deadlock and durable
// reconciliation remain separate OPEN gates. Offline tests never run this SQL.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { buildManualAdjustmentNativeSource } from "../parts-stock/manual-adjustment-native-source.mjs";

export const BIN = "/usr/lib/postgresql/17/bin";
export const PORT = "55438";
export const COMMAND_MS = 15000;
export const MAX_OUTPUT = 65536;
export const MANUAL_STOCK_STAGES = Object.freeze([
  "admission",
  "server-identity",
  "fresh-cluster",
  "fixture-setup",
  "locked-acl",
  "manual-commit-b2b-rejected",
  "manual-rollback-b2b-permitted",
  "b2b-commit-manual-rejected",
  "b2b-rollback-manual-permitted",
  "manual-commit-inquiry-rejected",
  "manual-rollback-inquiry-permitted",
  "inquiry-commit-manual-rejected",
  "inquiry-rollback-manual-permitted",
  "manual-commit-stale-cas-rejected",
  "manual-rollback-waiter-permitted",
  "outer-visibility-rollback",
  "late-item-fk-rollback",
  "late-business-fk-rollback",
  "complete",
]);
export const REQUIRED_MANUAL_STOCK_MARKERS = Object.freeze([
  "PASS nativePG17 manual-stock: locked-acl.",
  "PASS nativePG17 manual-stock: manual-commit-b2b-rejected.",
  "PASS nativePG17 manual-stock: manual-rollback-b2b-permitted.",
  "PASS nativePG17 manual-stock: b2b-commit-manual-rejected.",
  "PASS nativePG17 manual-stock: b2b-rollback-manual-permitted.",
  "PASS nativePG17 manual-stock: manual-commit-inquiry-rejected.",
  "PASS nativePG17 manual-stock: manual-rollback-inquiry-permitted.",
  "PASS nativePG17 manual-stock: inquiry-commit-manual-rejected.",
  "PASS nativePG17 manual-stock: inquiry-rollback-manual-permitted.",
  "PASS nativePG17 manual-stock: manual-commit-stale-cas-rejected.",
  "PASS nativePG17 manual-stock: manual-rollback-waiter-permitted.",
  "PASS nativePG17 manual-stock: outer-visibility-rollback.",
  "PASS nativePG17 manual-stock: late-item-fk-rollback.",
  "PASS nativePG17 manual-stock: late-business-fk-rollback.",
  "PASS nativePG17 manual-stock: complete.",
  "Native manual stock PostgreSQL17 rehearsal complete: synthetic owner sessions only.",
]);
export const MANUAL_STOCK_SERVER_PATTERN =
  "^NativeManualStockPG17 server_version_num=17[0-9]{4}; private cluster identity verified\\.$";
export const MANUAL_STOCK_FAILURE_PATTERN =
  "^FAIL nativePG17 manual-stock: stage=(" +
  MANUAL_STOCK_STAGES.join("|") +
  "), sqlState=([0-9A-Z]{5}|unavailable); no live acceptance\\.$";
const active = new Set();
const admitted = new WeakSet();
let interrupted = false;
let fatalSessionFailure = null;
let stage = "admission";
export function safeFailure(value, error) {
  const name = MANUAL_STOCK_STAGES.includes(value) ? value : "admission";
  let state = "unavailable";
  try {
    const descriptor = error && Object.getOwnPropertyDescriptor(error, "sqlState");
    if (
      descriptor &&
      "value" in descriptor &&
      typeof descriptor.value === "string" &&
      /^[0-9A-Z]{5}$/.test(descriptor.value)
    )
      state = descriptor.value;
  } catch {
    /* Never reflect getters, private diagnostics or SQL. */
  }
  return `FAIL nativePG17 manual-stock: stage=${name}, sqlState=${state}; no live acceptance.\n`;
}
export function validateContext(env, platform) {
  assert.equal(platform, "linux");
  assert.ok(env && typeof env === "object" && !Array.isArray(env));
  assert.ok([Object.prototype, null].includes(Object.getPrototypeOf(env)));
  const descriptors = Object.getOwnPropertyDescriptors(env);
  for (const key of Reflect.ownKeys(descriptors)) {
    assert.equal(typeof key, "string");
    assert.ok(!/^(?:PG|DB|DATABASE|SUPABASE_DB)/.test(key));
    assert.ok(descriptors[key].enumerable && Object.hasOwn(descriptors[key], "value"));
    assert.equal(typeof descriptors[key].value, "string");
  }
  const own = (key) => descriptors[key]?.value;
  assert.equal(own("GITHUB_ACTIONS"), "true");
  const temp = own("RUNNER_TEMP"),
    root = own("MANUAL_STOCK_NATIVE_ROOT");
  for (const value of [temp, root]) {
    assert.equal(typeof value, "string");
    assert.ok(value.startsWith("/") && value !== "/" && !/[\\\x00-\x1f\x7f]/.test(value));
    assert.equal(path.posix.normalize(value), value);
  }
  assert.equal(path.posix.dirname(root), temp);
  assert.match(path.posix.basename(root), /^manual-stock-native\.[A-Za-z0-9]{6}$/);
  return Object.freeze({
    temp,
    root,
    data: `${root}/data`,
    socket: `${root}/socket`,
    passfile: `${root}/pgpass`,
    servicefile: `${root}/pgservice`,
  });
}
export function clientOptions(context) {
  return Object.freeze({
    command: `${BIN}/psql`,
    args: Object.freeze([
      "-X",
      "-w",
      "-h",
      context.socket,
      "-p",
      PORT,
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-A",
      "-t",
      "-q",
      "-P",
      "pager=off",
      "-v",
      "ON_ERROR_STOP=1",
      "-v",
      "VERBOSITY=sqlstate",
    ]),
    env: Object.freeze({
      PATH: `${BIN}:/usr/bin:/bin`,
      LANG: "C.UTF-8",
      LC_ALL: "C.UTF-8",
      PGPASSFILE: context.passfile,
      PGSERVICEFILE: context.servicefile,
      PGSYSCONFDIR: context.root,
      PGCONNECT_TIMEOUT: "5",
      PGSSLMODE: "disable",
      PGCLIENTENCODING: "UTF8",
    }),
  });
}
export function assertPrivateMetadata(stat, uid, kind, mode) {
  assert.ok(!stat.isSymbolicLink());
  assert.ok(
    kind === "directory" ? stat.isDirectory() : kind === "socket" ? stat.isSocket() : stat.isFile(),
  );
  assert.equal(stat.uid, uid);
  assert.equal(stat.mode & 0o777, mode);
  if (kind === "file") assert.equal(stat.nlink, 1);
}
export function readPrivateFile(value, limit, uid, empty = false) {
  const fd = fs.openSync(value, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const before = fs.fstatSync(fd);
    assertPrivateMetadata(before, uid, "file", 0o600);
    assert.ok(before.size >= (empty ? 0 : 1) && before.size <= limit);
    const bytes = Buffer.alloc(before.size);
    let offset = 0;
    while (offset < bytes.length) {
      const length = fs.readSync(fd, bytes, offset, bytes.length - offset, offset);
      assert.ok(length > 0);
      offset += length;
    }
    const after = fs.fstatSync(fd),
      named = fs.lstatSync(value);
    assert.ok(!named.isSymbolicLink());
    for (const key of ["dev", "ino", "size", "mtimeMs", "ctimeMs"])
      assert.equal(after[key], before[key]);
    assert.equal(named.dev, before.dev);
    assert.equal(named.ino, before.ino);
    return bytes;
  } finally {
    fs.closeSync(fd);
  }
}
export function assertPostmaster(pidText, executable, args, uid, actualUid, context) {
  const pid = pidText.split("\n")[0];
  assert.match(pid, /^[1-9][0-9]{0,9}$/);
  assert.equal(actualUid, uid);
  assert.equal(executable, `${BIN}/postgres`);
  assert.deepEqual(args, [`${BIN}/postgres`, "-D", context.data]);
  return pid;
}
function validateFiles(context) {
  const uid = process.getuid();
  assert.ok(
    fs.lstatSync(context.temp).isDirectory() && !fs.lstatSync(context.temp).isSymbolicLink(),
  );
  assert.equal(fs.realpathSync(context.temp), context.temp);
  for (const value of [context.root, context.data, context.socket]) {
    assertPrivateMetadata(fs.lstatSync(value), uid, "directory", 0o700);
    assert.equal(fs.realpathSync(value), value);
  }
  for (const value of [context.passfile, context.servicefile])
    assert.equal(readPrivateFile(value, 1, uid, true).length, 0);
  assert.equal(readPrivateFile(`${context.data}/PG_VERSION`, 8, uid).toString("ascii"), "17\n");
  for (const program of ["postgres", "psql"]) {
    const value = `${BIN}/${program}`,
      stat = fs.lstatSync(value);
    assert.ok(stat.isFile() && !stat.isSymbolicLink() && stat.mode & 0o111);
    assert.equal(stat.uid, 0);
    assert.equal(stat.mode & 0o022, 0);
    assert.equal(fs.realpathSync(value), value);
  }
  const pidText = readPrivateFile(`${context.data}/postmaster.pid`, 4096, uid).toString("utf8"),
    pid = pidText.split("\n")[0];
  assert.match(pid, /^[1-9][0-9]{0,9}$/);
  const fd = fs.openSync(`/proc/${pid}/cmdline`, fs.constants.O_RDONLY),
    bytes = Buffer.alloc(8193);
  let length;
  try {
    length = fs.readSync(fd, bytes, 0, bytes.length, 0);
  } finally {
    fs.closeSync(fd);
  }
  assert.ok(length > 0 && length <= 8192);
  assertPostmaster(
    pidText,
    fs.realpathSync(`/proc/${pid}/exe`),
    bytes.subarray(0, length).toString("utf8").split("\0").filter(Boolean),
    uid,
    fs.statSync(`/proc/${pid}`).uid,
    context,
  );
  assertPrivateMetadata(fs.lstatSync(`${context.socket}/.s.PGSQL.${PORT}`), uid, "socket", 0o700);
  admitted.add(context);
}

export function observeStreamErrors(streams, failed) {
  for (const stream of streams)
    stream?.on("error", () => failed(new Error("Native mixed stock psql stream failed.")));
}
// An injected fake spawn permits offline transport tests. Real spawn requires
// this module's private admission witness; exported construction is not a bypass.
export class PsqlSession {
  constructor(context, spawnImpl = spawn, commandMs = COMMAND_MS) {
    if (spawnImpl === spawn)
      assert.ok(admitted.has(context) && !interrupted && commandMs === COMMAND_MS);
    assert.ok(Number.isSafeInteger(commandMs) && commandMs > 0 && commandMs <= COMMAND_MS);
    this.context = context;
    this.commandMs = commandMs;
    const config = clientOptions(context);
    this.child = spawnImpl(config.command, [...config.args], {
      shell: false,
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...config.env },
    });
    active.add(this);
    this.sequence = 0;
    this.buffer = "";
    this.stderr = "";
    this.outputBytes = 0;
    this.pending = null;
    this.ended = false;
    this.failure = null;
    this.closing = false;
    this.exited = new Promise((resolve) => {
      this.resolveExit = resolve;
    });
    observeStreamErrors([this.child.stdin, this.child.stdout, this.child.stderr], (error) =>
      this.fail(error),
    );
    this.child.stdout?.setEncoding("utf8");
    this.child.stderr?.setEncoding("utf8");
    this.child.stdout?.on("data", (data) => this.receive(data));
    this.child.stderr?.on("data", (data) => {
      this.outputBytes += Buffer.byteLength(data);
      if (this.outputBytes > MAX_OUTPUT)
        return this.fail(new Error("Native mixed stock output limit."));
      this.stderr += data;
      // Diagnostics arriving after an already delivered marker are never
      // hidden by a later explicit close; expected SQL errors remain pending
      // until ON_ERROR_STOP exits and the child CLOSE event settles rejection.
      if (!this.pending) this.fail(new Error("Native mixed stock late diagnostics."));
    });
    this.child.once("error", () => this.fail(new Error("Native mixed stock psql unavailable.")));
    this.child.once("close", (code, signal) => {
      this.ended = true;
      clearTimeout(this.killer);
      active.delete(this);
      const pending = this.pending;
      if (pending) {
        clearTimeout(pending.timer);
        this.pending = null;
        const error = this.failure ?? new Error("Native mixed stock command failed.");
        error.sqlState = this.stderr.match(/(?:ERROR|FATAL):\s+([0-9A-Z]{5})\b/)?.[1];
        pending.reject(error);
      } else if ((code !== 0 || signal || this.stderr.length) && !this.closing) {
        this.failure ??= new Error("Native mixed stock session failed.");
        fatalSessionFailure ??= this.failure;
      }
      this.resolveExit();
    });
  }
  fail(error) {
    this.failure ??= error;
    fatalSessionFailure ??= this.failure;
    void this.close(); // Pending failures settle only when the child CLOSES.
  }
  receive(data) {
    this.outputBytes += Buffer.byteLength(data);
    if (this.outputBytes > MAX_OUTPUT)
      return this.fail(new Error("Native mixed stock output limit."));
    this.buffer += data;
    while (this.buffer.includes("\n")) {
      const index = this.buffer.indexOf("\n"),
        line = this.buffer.slice(0, index).replace(/\r$/, "");
      this.buffer = this.buffer.slice(index + 1);
      if (!this.pending) return this.fail(new Error("Unsolicited native manual stock output."));
      if (line === this.pending.marker) {
        if (this.stderr.length || this.failure || interrupted || this.buffer.length)
          return this.fail(new Error("Native mixed stock diagnostics were not empty."));
        const { resolve, lines, timer } = this.pending;
        clearTimeout(timer);
        this.pending = null;
        resolve(lines.filter((value) => value !== ""));
      } else this.pending.lines.push(line);
    }
  }
  command(sql) {
    if (this.pending || this.ended || this.closing || this.failure || interrupted)
      return Promise.reject(new Error("Native mixed stock session unavailable."));
    if (typeof sql !== "string" || Buffer.byteLength(sql) > 131072 || sql.includes("\0"))
      return Promise.reject(new Error("Native mixed stock input limit."));
    const marker = `MANUAL_STOCK_NATIVE_DONE_${++this.sequence}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => this.fail(new Error("Native mixed stock command deadline.")),
        this.commandMs,
      );
      this.pending = { marker, resolve, reject, timer, lines: [] };
      try {
        this.child.stdin.write(`${sql}\n\\echo ${marker}\n`, (error) => {
          if (error) this.fail(new Error("Native mixed stock input failed."));
        });
      } catch {
        this.fail(new Error("Native mixed stock input failed."));
      }
    });
  }
  async close() {
    if (!this.ended && !this.closing) {
      this.closing = true;
      this.child.stdin?.destroy();
      this.child.kill("SIGTERM");
      this.killer = setTimeout(() => {
        if (!this.ended) this.child.kill("SIGKILL");
      }, 1000);
    }
    await this.exited;
  }
}

const single = (lines) => {
  assert.equal(lines.length, 1);
  return lines[0];
};
const json = async (session, sql) => JSON.parse(single(await session.command(sql)));
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const quotedUuid = (value) => {
  assert.match(value, uuidPattern);
  return `'${value}'::uuid`;
};
const text = (value) =>
  value === null
    ? "NULL"
    : `pg_catalog.convert_from(pg_catalog.decode('${Buffer.from(value, "utf8").toString("hex")}','hex'),'UTF8')`;
const jsonb = (value) => `${text(JSON.stringify(value))}::jsonb`;
export function assertServerIdentity(value, context) {
  assert.match(value.version, /^17[0-9]{4}$/);
  assert.match(value.systemId, /^[1-9][0-9]{0,19}$/);
  assert.deepEqual(
    { ...value, version: undefined, systemId: undefined },
    {
      version: undefined,
      systemId: undefined,
      data: context.data,
      socket: context.socket,
      port: PORT,
      listen: "",
      user: "postgres",
      session: "postgres",
      owner: "postgres",
      super: true,
      database: "postgres",
      recovery: false,
      encoding: "UTF8",
    },
  );
  return value.version;
}
export function assertFreshCluster(value) {
  assert.deepEqual(value, {
    roles: ["postgres"],
    databases: ["postgres", "template0", "template1"],
    memberships: "0",
    extraSchemas: [],
    publicObjects: "0",
    publicFunctions: "0",
    extensions: ["plpgsql"],
    foreignServers: "0",
    subscriptions: "0",
  });
}
async function session(context, subject = null) {
  const value = new PsqlSession(context);
  try {
    await value.command(
      "SET client_min_messages=warning; SET statement_timeout='12s'; SET lock_timeout='8s'; SET idle_in_transaction_session_timeout='20s'; SET standard_conforming_strings=on;",
    );
    value.pid = Number(single(await value.command("SELECT pg_backend_pid();")));
    assert.ok(Number.isSafeInteger(value.pid) && value.pid > 0);
    if (subject !== null)
      await value.command(`SELECT set_config('test.user',${text(subject)},false);`);
    return value;
  } catch (error) {
    await value.close();
    throw error;
  }
}
async function withWriters(context, observer, subject, run) {
  const values = [];
  try {
    values.push(await session(context, subject));
    values.push(await session(context, subject));
    assert.equal(new Set([observer.pid, ...values.map((value) => value.pid)]).size, 3);
    await run(...values);
  } finally {
    await Promise.all(values.map((value) => value.close()));
  }
}
export async function observedBlock(observer, waiter, blocker) {
  assert.equal(new Set([observer.pid, waiter.pid, blocker.pid]).size, 3);
  const deadline = performance.now() + 4000;
  while (performance.now() < deadline) {
    assert.ok(!interrupted);
    const value = await json(
      observer,
      `SELECT json_build_object('exists',EXISTS(SELECT 1 FROM pg_stat_activity WHERE pid=${waiter.pid}),
      'blocked',${blocker.pid}=ANY(pg_blocking_pids(${waiter.pid})),
      'activeLock',EXISTS(SELECT 1 FROM pg_stat_activity WHERE pid=${waiter.pid} AND state='active' AND wait_event_type='Lock'));`,
    );
    assert.equal(value.exists, true);
    if (value.blocked === true && value.activeLock === true) return;
    await new Promise((resolve) => setTimeout(resolve, 25)); // Poll cadence is NOT the evidence.
  }
  throw new Error("Verified native manual stock blocking barrier absent.");
}
export function expectedError(pending, expectedState) {
  const checked = pending.then(
    () => {
      throw new Error("Required native manual stock denial absent.");
    },
    (error) => {
      let observed;
      try {
        const descriptor = error && Object.getOwnPropertyDescriptor(error, "sqlState");
        if (
          descriptor &&
          "value" in descriptor &&
          typeof descriptor.value === "string" &&
          /^[0-9A-Z]{5}$/.test(descriptor.value)
        )
          observed = descriptor.value;
      } catch {
        /* No getter/raw error reflection. */
      }
      if (observed !== expectedState) {
        const failure = new Error("Unexpected native manual stock SQL denial.");
        if (observed !== undefined) failure.sqlState = observed;
        throw failure;
      }
    },
  );
  checked.catch(() => {});
  return checked;
}
const inquiryFields = Object.freeze([
  "status",
  "reserved_item_id",
  "reserved_quantity",
  "reserved_until",
  "response_note",
  "responded_at",
  "responded_by",
]);
const acceptanceFields = Object.freeze({
  "public.parts_orders": ["status", "supplier_note", "accepted_at", "updated_at"],
  "public.parts_order_lines": ["accepted_quantity", "updated_at"],
  "public.business_inventory_items": ["qty_on_hold", "updated_at"],
});

// Same-cluster complete graph witnesses, NOT backups. Every actual NUMERIC is
// converted to TEXT before JSON hashing. All selected data, events, synthetic
// Auth, catalog/ACL/RLS/defaults/FKs/functions/triggers, role flags, session
// settings and sequence state are included. No row data or SQL is printed.
async function graphReader(observer, source) {
  const names = source.tables.map(([schema, table]) => `${schema}.${table}`);
  assert.equal(names.length, 14);
  assert.equal(new Set(names).size, 14);
  for (const name of names) assert.match(name, /^[a-z_]+\.[a-z_]+$/);
  const columns = await json(
    observer,
    `SELECT coalesce(json_agg(json_build_object('table',n.nspname||'.'||c.relname,'name',a.attname) ORDER BY n.nspname,c.relname,a.attnum),'[]'::json)
    FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE a.attnum>0 AND NOT a.attisdropped AND a.atttypid='pg_catalog.numeric'::regtype
      AND a.attrelid IN(${names.map((name) => `'${name}'::regclass`).join(",")});`,
  );
  assert.ok(Array.isArray(columns) && columns.length > 0 && columns.length < 128);
  const numeric = new Map(names.map((name) => [name, []]));
  for (const column of columns) {
    assert.ok(numeric.has(column.table));
    assert.match(column.name, /^[a-z_][a-z0-9_]*$/);
    assert.ok(!numeric.get(column.table).includes(column.name));
    numeric.get(column.table).push(column.name);
  }
  const rowExpression = (name, alias = "t") =>
    `to_jsonb(${alias})` +
    (numeric.get(name).length
      ? `||jsonb_build_object(${numeric
          .get(name)
          .map((column) => `'${column}',${alias}.${column}::text`)
          .join(",")})`
      : "");
  const schemas =
    "('auth','public','shop_manager','mixed_reservation_candidate','manual_stock_candidate')";
  const catalogQueries = {
    namespaces: `SELECT n.nspname,r.rolname owner,n.nspacl::text FROM pg_namespace n JOIN pg_roles r ON r.oid=n.nspowner WHERE n.nspname IN ${schemas} ORDER BY 1`,
    tables: `SELECT n.nspname,c.relname,c.relkind,r.rolname owner,c.relrowsecurity,c.relforcerowsecurity,c.relacl::text FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner WHERE n.nspname IN ${schemas} AND c.relkind IN('r','S') ORDER BY 1,2`,
    columns: `SELECT n.nspname,c.relname,a.attname,format_type(a.atttypid,a.atttypmod) type,a.attnotnull,a.attacl::text,pg_get_expr(d.adbin,d.adrelid) default_expression FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum WHERE n.nspname IN ${schemas} AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped ORDER BY 1,2,a.attnum`,
    constraints: `SELECT n.nspname,c.relname,k.conname,k.contype,k.convalidated,k.condeferrable,k.condeferred,pg_get_constraintdef(k.oid) definition FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ${schemas} ORDER BY 1,2,3`,
    indexes: `SELECT schemaname,tablename,indexname,indexdef FROM pg_indexes WHERE schemaname IN ${schemas} ORDER BY 1,2,3`,
    policies: `SELECT * FROM pg_policies WHERE schemaname IN ${schemas} ORDER BY schemaname,tablename,policyname`,
    functions: `SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) args,r.rolname owner,p.prosecdef,p.provolatile,p.proconfig,p.proacl::text,pg_get_functiondef(p.oid) definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_roles r ON r.oid=p.proowner WHERE n.nspname IN ${schemas} ORDER BY 1,2,3`,
    triggers: `SELECT n.nspname,c.relname,t.tgname,t.tgenabled,t.tgisinternal,pg_get_triggerdef(t.oid) definition FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ${schemas} ORDER BY 1,2,3`,
    roles:
      "SELECT rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolconnlimit,rolvaliduntil,rolbypassrls FROM pg_roles ORDER BY rolname",
    memberships:
      "SELECT pg_get_userbyid(roleid) role,pg_get_userbyid(member) member,pg_get_userbyid(grantor) grantor,admin_option,inherit_option,set_option FROM pg_auth_members ORDER BY 1,2,3",
    types: `SELECT n.nspname,t.typname,t.typtype,t.typcategory,r.rolname owner,t.typacl::text,t.typbasetype::regtype::text base,t.typtypmod,t.typnotnull,t.typdefault,
      (SELECT coalesce(jsonb_agg(e.enumlabel ORDER BY e.enumsortorder),'[]'::jsonb) FROM pg_enum e WHERE e.enumtypid=t.oid) labels
      FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace JOIN pg_roles r ON r.oid=t.typowner WHERE n.nspname IN ${schemas} ORDER BY 1,2`,
    defaultAcl:
      "SELECT r.rolname owner,COALESCE(n.nspname,'GLOBAL') scope,d.defaclobjtype,d.defaclacl::text FROM pg_default_acl d JOIN pg_roles r ON r.oid=d.defaclrole LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace ORDER BY 1,2,3",
  };
  const digest = async (normalization = { fields: [], exclude: [] }) => {
    const data = names.map((name) => {
      let expression = rowExpression(name);
      for (const change of normalization.fields.filter((entry) => entry.table === name))
        expression = `CASE WHEN t.id=${quotedUuid(change.id)} THEN (${expression})||${jsonb(change.values)} ELSE (${expression}) END`;
      const exclude = normalization.exclude.filter((entry) => entry.table === name);
      const where = exclude.length
        ? ` WHERE t.id NOT IN(${exclude.map((entry) => quotedUuid(entry.id)).join(",")})`
        : "";
      return `'${name}',(SELECT coalesce(jsonb_agg(${expression} ORDER BY t.${name === "public.business_types" ? "slug" : "id"}),'[]'::jsonb) FROM ${name} t${where})`;
    });
    const catalog = Object.entries(catalogQueries).map(
      ([name, sql]) =>
        `'${name}',(SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) FROM (${sql}) c)`,
    );
    const value = single(
      await observer.command(`SELECT encode(sha256(convert_to(jsonb_build_object(
      'data',jsonb_build_object(${data.join(",")}),
      'catalog',jsonb_build_object(${catalog.join(",")}),
      'settings',jsonb_build_object('user',current_user,'session',session_user,'role',current_setting('role'),'search_path',current_setting('search_path'),'subject',current_setting('test.user',true),'statement_timeout',current_setting('statement_timeout'),'lock_timeout',current_setting('lock_timeout')),
      'sequence',(SELECT jsonb_build_object('last_value',last_value::text,'is_called',is_called) FROM public.parts_order_number_seq)
      )::text,'UTF8')),'hex');`),
    );
    assert.match(value, /^[a-f0-9]{64}$/);
    return value;
  };
  const rows = async (reader, cohort) =>
    json(
      reader,
      `SELECT json_build_object(
    'order',(SELECT ${rowExpression("public.parts_orders")} FROM public.parts_orders t WHERE id=${quotedUuid(cohort.order)}),
    'line',(SELECT ${rowExpression("public.parts_order_lines")} FROM public.parts_order_lines t WHERE id=${quotedUuid(cohort.line)}),
    'item',(SELECT ${rowExpression("public.business_inventory_items")} FROM public.business_inventory_items t WHERE id=${quotedUuid(cohort.item)}),
    'inquiry',(SELECT ${rowExpression("public.network_part_inquiries")} FROM public.network_part_inquiries t WHERE id=${quotedUuid(cohort.inquiry)}),
    'reservations',(SELECT coalesce(json_agg(${rowExpression("public.parts_reservations")} ORDER BY id),'[]'::json) FROM public.parts_reservations t WHERE order_id=${quotedUuid(cohort.order)}),
    'events',(SELECT coalesce(json_agg(to_jsonb(t) ORDER BY id),'[]'::json) FROM public.parts_order_events t WHERE order_id=${quotedUuid(cohort.order)}),
    'movements',(SELECT coalesce(json_agg(${rowExpression("public.business_inventory_movements")} ORDER BY id),'[]'::json) FROM public.business_inventory_movements t WHERE item_id=${quotedUuid(cohort.item)} OR id IN(${quotedUuid(cohort.movement)},${quotedUuid(cohort.secondMovement)})));`,
    );
  const persisted = async (cohort, witness) => {
    // Full-row comparisons bind every acknowledged field after COMMIT, not
    // just the fields later allowed in normalized snapshot comparison.
    const pairs = [
      ["order", "public.parts_orders", cohort.order],
      ["line", "public.parts_order_lines", cohort.line],
      ["item", "public.business_inventory_items", cohort.item],
      ["inquiry", "public.network_part_inquiries", cohort.inquiry],
    ];
    const predicates = pairs.map(
      ([key, name, id]) =>
        `(SELECT ${rowExpression(name)}=${jsonb(witness[key])} FROM ${name} t WHERE id=${quotedUuid(id)})`,
    );
    for (const [key, name] of [
      ["reservations", "public.parts_reservations"],
      ["events", "public.parts_order_events"],
    ])
      predicates.push(
        `(SELECT coalesce(jsonb_agg(${rowExpression(name)} ORDER BY id),'[]'::jsonb)=${jsonb(witness[key])} FROM ${name} t WHERE order_id=${quotedUuid(cohort.order)})`,
      );
    predicates.push(
      `(SELECT coalesce(jsonb_agg(${rowExpression("public.business_inventory_movements")} ORDER BY id),'[]'::jsonb)=${jsonb(witness.movements)} FROM public.business_inventory_movements t WHERE item_id=${quotedUuid(cohort.item)} OR id IN(${quotedUuid(cohort.movement)},${quotedUuid(cohort.secondMovement)}))`,
    );
    assert.equal(
      single(await observer.command(`SELECT (${predicates.join(" AND ")})::text;`)),
      "true",
    );
  };
  return { digest, rows, persisted };
}

function cohortIds(index) {
  assert.ok(Number.isSafeInteger(index) && index >= 1 && index <= 13);
  const ending = String(index).padStart(12, "0");
  return Object.freeze({
    movement: `85000000-0000-4000-8000-${ending}`,
    secondMovement: `86000000-0000-4000-8000-${ending}`,
    item: `81000000-0000-4000-8000-${ending}`,
    inquiry: `82000000-0000-4000-8000-${ending}`,
    order: `83000000-0000-4000-8000-${ending}`,
    line: `84000000-0000-4000-8000-${ending}`,
  });
}
async function seedFresh(observer, ids, cohort) {
  await observer.command(`INSERT INTO public.business_inventory_items(id,business_id,name,qty_on_hand,updated_at)
    VALUES(${quotedUuid(cohort.item)},${quotedUuid(ids.business)},'Fresh synthetic native item',10,'2001-01-01T00:00:00Z');
    INSERT INTO public.network_part_inquiries(id,business_id,item_id,part_name,contact_name,contact_email)
    VALUES(${quotedUuid(cohort.inquiry)},${quotedUuid(ids.business)},${quotedUuid(cohort.item)},'Fresh synthetic inquiry','Fixture','native@example.invalid');
    INSERT INTO public.parts_orders(id,requester_business_id,supplier_business_id,created_by,status,updated_at)
    VALUES(${quotedUuid(cohort.order)},${quotedUuid(ids.otherBusiness)},${quotedUuid(ids.business)},${quotedUuid(ids.actor)},'submitted','2001-01-01T00:00:00Z');
    INSERT INTO public.parts_order_lines(id,order_id,inventory_item_id,name_snapshot,requested_quantity,accepted_quantity,unit_price,line_total,updated_at)
    VALUES(${quotedUuid(cohort.line)},${quotedUuid(cohort.order)},${quotedUuid(cohort.item)},'Fresh synthetic native B2B line',8,0,0,0,'2001-01-01T00:00:00Z');`);
}
const transitionSQL = (cohort) =>
  `SELECT public.transition_parts_network_order(${quotedUuid(cohort.order)},'accepted','Synthetic transition note',72);`;
const inquirySQL = (ids, cohort, quantity) => {
  assert.ok(["2", "5"].includes(quantity));
  return `SELECT mixed_reservation_candidate.reserve_inquiry(${quotedUuid(ids.actor)},${quotedUuid(ids.business)},${quotedUuid(cohort.inquiry)},${quotedUuid(cohort.item)},${quantity}::numeric,24,'Synthetic inquiry note');`;
};
async function inquiryResult(pending, ids, cohort, quantity, orderHolds) {
  const ack = JSON.parse(single(await pending));
  assert.deepEqual(
    Object.keys(ack).sort(),
    [
      "accountId",
      "businessId",
      "inquiryId",
      "itemId",
      "quantity",
      "reservedUntil",
      "otherInquiryHolds",
      "orderHolds",
      "availableBefore",
      "availableAfter",
    ].sort(),
  );
  for (const [name, value] of Object.entries({
    accountId: ids.actor,
    businessId: ids.business,
    inquiryId: cohort.inquiry,
    itemId: cohort.item,
  }))
    assert.equal(ack[name], value);
  const units = (value) => {
    assert.match(value, /^\d+(?:\.\d{1,2})?$/);
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  };
  assert.equal(units(ack.quantity), BigInt(quantity) * 100n);
  assert.equal(units(ack.orderHolds), BigInt(orderHolds) * 100n);
  assert.equal(units(ack.otherInquiryHolds), 0n);
  assert.equal(units(ack.availableBefore), (10n - BigInt(orderHolds)) * 100n);
  assert.equal(units(ack.availableAfter), (10n - BigInt(orderHolds) - BigInt(quantity)) * 100n);
  assert.ok(Number.isFinite(Date.parse(ack.reservedUntil)));
}
function assertFreshWitness(before, ids, cohort) {
  for (const key of ["order", "line", "item", "inquiry"]) assert.ok(before[key]);
  assert.equal(before.order.status, "submitted");
  assert.equal(before.order.supplier_business_id, ids.business);
  assert.equal(before.line.inventory_item_id, cohort.item);
  assert.equal(before.line.requested_quantity, "8.00");
  assert.equal(before.line.accepted_quantity, "0.00");
  assert.equal(before.item.qty_on_hand, "10.00");
  assert.equal(before.item.qty_on_hold, "0");
  assert.equal(before.inquiry.reserved_quantity, null);
  assert.deepEqual(before.reservations, []);
  assert.deepEqual(before.events, []);
  assert.deepEqual(before.movements, []);
}
function acceptanceNormalization(before, after, ids, cohort) {
  assert.equal(after.order.id, cohort.order);
  assert.equal(after.order.status, "accepted");
  assert.equal(after.order.supplier_note, "Synthetic transition note");
  assert.ok(Number.isFinite(Date.parse(after.order.accepted_at)));
  assert.equal(after.line.accepted_quantity, "8.00");
  assert.equal(after.item.qty_on_hand, "10.00");
  assert.equal(after.item.qty_on_hold, "8.00");
  for (const row of [after.order, after.line, after.item]) {
    assert.equal(row.updated_at, after.order.accepted_at);
    assert.ok(Date.parse(row.updated_at) > Date.parse("2001-01-01T00:00:00Z"));
  }
  assert.equal(after.reservations.length, 1);
  const reservation = after.reservations[0];
  assert.deepEqual(
    Object.keys(reservation).sort(),
    [
      "id",
      "order_id",
      "order_line_id",
      "inventory_item_id",
      "supplier_business_id",
      "quantity",
      "expires_at",
      "released_at",
      "fulfilled_at",
      "created_by",
      "created_at",
    ].sort(),
  );
  assert.match(reservation.id, uuidPattern);
  assert.equal(reservation.order_id, cohort.order);
  assert.equal(reservation.order_line_id, cohort.line);
  assert.equal(reservation.inventory_item_id, cohort.item);
  assert.equal(reservation.supplier_business_id, ids.business);
  assert.equal(reservation.quantity, "8.00");
  assert.equal(reservation.created_by, ids.actor);
  assert.equal(reservation.created_at, after.order.accepted_at);
  assert.equal(reservation.released_at, null);
  assert.equal(reservation.fulfilled_at, null);
  assert.equal(
    Date.parse(reservation.expires_at) - Date.parse(reservation.created_at),
    72 * 60 * 60 * 1000,
  );
  assert.equal(after.events.length, 1);
  const event = after.events[0];
  assert.deepEqual(
    Object.keys(event).sort(),
    [
      "id",
      "order_id",
      "actor_id",
      "event_type",
      "from_status",
      "to_status",
      "note",
      "metadata",
      "created_at",
    ].sort(),
  );
  assert.match(event.id, uuidPattern);
  assert.equal(event.order_id, cohort.order);
  assert.equal(event.actor_id, ids.actor);
  assert.equal(event.event_type, "accepted");
  assert.equal(event.from_status, "submitted");
  assert.equal(event.to_status, "accepted");
  assert.equal(event.note, "Synthetic transition note");
  assert.deepEqual(event.metadata, {});
  assert.equal(event.created_at, after.order.accepted_at);
  const rows = [
    ["public.parts_orders", cohort.order, "order"],
    ["public.parts_order_lines", cohort.line, "line"],
    ["public.business_inventory_items", cohort.item, "item"],
  ];
  return {
    fields: rows.map(([table, id, key]) => ({
      table,
      id,
      values: Object.fromEntries(
        acceptanceFields[table].map((field) => [field, before[key][field]]),
      ),
    })),
    exclude: [
      { table: "public.parts_reservations", id: reservation.id },
      { table: "public.parts_order_events", id: event.id },
    ],
  };
}
function inquiryNormalization(before, after, ids, cohort, quantity) {
  const row = after.inquiry;
  assert.equal(row.id, cohort.inquiry);
  assert.equal(row.status, "accepted");
  assert.equal(row.reserved_item_id, cohort.item);
  assert.equal(row.reserved_quantity, `${quantity}.00`);
  assert.equal(row.response_note, "Synthetic inquiry note");
  assert.equal(row.responded_by, ids.actor);
  assert.equal(before.inquiry.responded_at, null);
  assert.ok(Number.isFinite(Date.parse(row.responded_at)));
  assert.equal(Date.parse(row.reserved_until) - Date.parse(row.responded_at), 24 * 60 * 60 * 1000);
  return {
    fields: [
      {
        table: "public.network_part_inquiries",
        id: cohort.inquiry,
        values: Object.fromEntries(inquiryFields.map((field) => [field, before.inquiry[field]])),
      },
    ],
    exclude: [],
  };
}

const manualSQL = (ids, cohort, delta, second = false) => {
  assert.ok(["-6", "-3", "2"].includes(delta));
  return `SELECT manual_stock_candidate.adjust(${quotedUuid(ids.actor)},${quotedUuid(ids.business)},${quotedUuid(cohort.item)},${quotedUuid(second ? cohort.secondMovement : cohort.movement)},10::numeric,${delta}::numeric,'Synthetic manual adjustment');`;
};
async function manualResult(pending, ids, cohort, delta, second = false) {
  const ack = JSON.parse(single(await pending));
  // Every successful manual cohort starts at ten with no mixed/counter hold.
  // All floor-conflict cases must reject rather than reach this acknowledgement.
  const quantityAfter = { "-6": "4.00", "-3": "7.00", 2: "12.00" }[delta];
  assert.ok(quantityAfter);
  assert.deepEqual(ack, {
    accountId: ids.actor,
    businessId: ids.business,
    itemId: cohort.item,
    movementId: second ? cohort.secondMovement : cohort.movement,
    quantityBefore: "10.00",
    delta: `${delta}.00`,
    quantityAfter,
    inquiryHolds: "0",
    orderHolds: "0",
    counterHolds: "0",
    protectedFloor: "0",
    mixedReservationAvailabilityAfter: quantityAfter,
    availableAfter: quantityAfter,
  });
}
function manualNormalization(before, after, ids, cohort, delta, second = false) {
  const quantityAfter = { "-6": "4.00", "-3": "7.00", 2: "12.00" }[delta];
  assert.ok(quantityAfter);
  assert.ok(Date.parse(after.item.updated_at) > Date.parse("2001-01-01T00:00:00Z"));
  const movement = {
    id: second ? cohort.secondMovement : cohort.movement,
    item_id: cohort.item,
    business_id: ids.business,
    delta: `${delta}.00`,
    reason: "Synthetic manual adjustment",
    tow_request_id: null,
    actor_id: ids.actor,
    created_at: after.item.updated_at,
  };
  // Exact full item and eight-field movement witnesses. No whole-row masking.
  assert.deepEqual(after, {
    ...before,
    item: { ...before.item, qty_on_hand: quantityAfter, updated_at: after.item.updated_at },
    movements: [movement],
  });
  return {
    fields: [
      {
        table: "public.business_inventory_items",
        id: cohort.item,
        values: { qty_on_hand: before.item.qty_on_hand, updated_at: before.item.updated_at },
      },
    ],
    exclude: [{ table: "public.business_inventory_movements", id: movement.id }],
  };
}

let markerIndex = 0;
function pass(name) {
  assert.ok(!interrupted);
  const line = `PASS nativePG17 manual-stock: ${name}.`;
  assert.equal(line, REQUIRED_MANUAL_STOCK_MARKERS[markerIndex++]);
  process.stdout.write(line + "\n");
}

async function rehearse(context) {
  let observer = await session(context);
  try {
    stage = "server-identity";
    const identity = await json(
      observer,
      `SELECT json_build_object('version',current_setting('server_version_num'),'systemId',(pg_control_system()).system_identifier::text,
      'data',current_setting('data_directory'),'socket',current_setting('unix_socket_directories'),'port',current_setting('port'),'listen',current_setting('listen_addresses'),
      'user',current_user,'session',session_user,'database',current_database(),'owner',pg_get_userbyid(d.datdba),'super',r.rolsuper,'recovery',pg_is_in_recovery(),'encoding',current_setting('server_encoding'))
      FROM pg_roles r CROSS JOIN pg_database d WHERE r.rolname=current_user AND d.datname=current_database();`,
    );
    const version = assertServerIdentity(identity, context);
    process.stdout.write(
      `NativeManualStockPG17 server_version_num=${version}; private cluster identity verified.\n`,
    );
    stage = "fresh-cluster";
    assertFreshCluster(
      await json(
        observer,
        `SELECT json_build_object(
      'roles',(SELECT json_agg(rolname ORDER BY rolname) FROM pg_roles WHERE rolname !~ '^pg_'),
      'databases',(SELECT json_agg(datname ORDER BY datname) FROM pg_database),
      'memberships',(SELECT count(*)::text FROM pg_auth_members WHERE pg_get_userbyid(member) !~ '^pg_'),
      'extraSchemas',(SELECT coalesce(json_agg(nspname ORDER BY nspname),'[]'::json) FROM pg_namespace WHERE nspname NOT IN('public','information_schema') AND nspname !~ '^pg_'),
      'publicObjects',(SELECT count(*)::text FROM pg_class WHERE relnamespace='public'::regnamespace),
      'publicFunctions',(SELECT count(*)::text FROM pg_proc WHERE pronamespace='public'::regnamespace),
      'extensions',(SELECT json_agg(extname ORDER BY extname) FROM pg_extension),
      'foreignServers',(SELECT count(*)::text FROM pg_foreign_server),'subscriptions',(SELECT count(*)::text FROM pg_subscription));`,
      ),
    );

    stage = "fixture-setup";
    const source = buildManualAdjustmentNativeSource();
    assert.equal(source.selectedSources.length, 49);
    assert.equal(source.tables.length, 14);
    assert.equal(source.setupStatements.length, 75);
    assert.equal(source.installationStatements.length, 77);
    assert.equal(
      source.manualCandidatePin.sha256,
      "6b2899e15dc75ecffe943760604651aca9c63c22f4a7bc1bd4ca94bc8274b250",
    );
    assert.equal(
      Object.values(source.manualMetadata).filter((value) => value === false).length,
      13,
    );
    for (const sql of source.installationStatements) {
      assert.ok(typeof sql === "string" && sql.trimEnd().endsWith(";"));
      await observer.command(sql);
    }
    const ids = source.ids;
    let graph = await graphReader(observer, source);
    assert.equal(
      single(
        await observer.command(
          "SELECT count(*)::text FROM pg_constraint WHERE contype='f' AND connamespace IN('auth'::regnamespace,'public'::regnamespace,'shop_manager'::regnamespace);",
        ),
      ),
      "30",
    );
    stage = "locked-acl";
    const locked = await graph.digest();
    for (const role of ["anon", "authenticated", "service_role"]) {
      const allowed = await json(
        observer,
        `SELECT json_build_object('b2b',has_function_privilege('${role}',${text(source.transitionSignature)},'EXECUTE'),'inquiry',has_function_privilege('${role}',${text(source.signature)},'EXECUTE'),'manual',has_function_privilege('${role}',${text(source.manualSignature)},'EXECUTE'),'authSelect',has_table_privilege('${role}','auth.users','SELECT'),'authUpdate',has_table_privilege('${role}','auth.users','UPDATE'));`,
      );
      assert.deepEqual(allowed, {
        b2b: false,
        inquiry: false,
        manual: false,
        authSelect: false,
        authUpdate: false,
      });
      for (const sql of [
        transitionSQL(cohortIds(1)),
        inquirySQL(ids, cohortIds(1), "5"),
        manualSQL(ids, cohortIds(1), "2"),
      ]) {
        const denied = await session(context);
        try {
          await denied.command(`SET ROLE ${role};`);
          await expectedError(denied.command(sql), "42501");
        } finally {
          await denied.close();
        }
        assert.equal(await graph.digest(), locked);
      }
    }
    pass("locked-acl");

    // Each pair is a fresh cohort, using actual retained B2B acceptance or
    // private inquiry/manual writers. The unrelated original raw seed is never
    // treated as a concurrency writer and remains in every graph digest.
    for (const [index, first, other, commit, delta, marker, denial] of [
      [1, "manual", "b2b", true, "-6", "manual-commit-b2b-rejected", "P0001"],
      [2, "manual", "b2b", false, "-6", "manual-rollback-b2b-permitted", null],
      [3, "b2b", "manual", true, "-3", "b2b-commit-manual-rejected", "22023"],
      [4, "b2b", "manual", false, "-3", "b2b-rollback-manual-permitted", null],
      [5, "manual", "inquiry", true, "-6", "manual-commit-inquiry-rejected", "22023"],
      [6, "manual", "inquiry", false, "-6", "manual-rollback-inquiry-permitted", null],
      [7, "inquiry", "manual", true, "-6", "inquiry-commit-manual-rejected", "22023"],
      [8, "inquiry", "manual", false, "-6", "inquiry-rollback-manual-permitted", null],
      [9, "manual", "manual", true, "2", "manual-commit-stale-cas-rejected", "40001"],
      [10, "manual", "manual", false, "2", "manual-rollback-waiter-permitted", null],
    ]) {
      stage = marker;
      // Keep the inherited cumulative65,536-byte session cap unchanged. Close
      // each observer before rebinding a bounded fresh cohort observer/graph.
      await observer.close();
      observer = await session(context);
      graph = await graphReader(observer, source);
      const cohort = cohortIds(index);
      await seedFresh(observer, ids, cohort);
      const before = await graph.rows(observer, cohort);
      assertFreshWitness(before, ids, cohort);
      const baseline = await graph.digest();
      const sql = (family, second) =>
        family === "manual"
          ? manualSQL(ids, cohort, delta, second)
          : family === "b2b"
            ? transitionSQL(cohort)
            : inquirySQL(ids, cohort, "5");
      const acknowledge = async (pending, family, second) => {
        if (family === "manual") await manualResult(pending, ids, cohort, delta, second);
        else if (family === "inquiry") await inquiryResult(pending, ids, cohort, "5", "0");
        else
          assert.deepEqual(JSON.parse(single(await pending)), {
            id: cohort.order,
            status: "accepted",
          });
      };
      const normalize = (family, after, second) =>
        family === "manual"
          ? manualNormalization(before, after, ids, cohort, delta, second)
          : family === "b2b"
            ? acceptanceNormalization(before, after, ids, cohort)
            : inquiryNormalization(before, after, ids, cohort, "5");
      await withWriters(context, observer, ids.actor, async (writer, waiter) => {
        await writer.command("BEGIN;");
        await acknowledge(writer.command(sql(first, false)), first, false);
        const firstWitness = await graph.rows(writer, cohort);
        const firstNormalization = normalize(first, firstWitness, false);
        const pending = waiter.command(sql(other, first === "manual" && other === "manual"));
        pending.catch(() => {});
        const denied = commit ? expectedError(pending, denial) : null;
        await observedBlock(observer, waiter, writer);
        assert.equal(await graph.digest(), baseline);
        await writer.command(commit ? "COMMIT;" : "ROLLBACK;");
        let witness, normalization;
        if (commit) {
          await denied;
          witness = firstWitness;
          normalization = firstNormalization;
        } else {
          await acknowledge(pending, other, first === "manual" && other === "manual");
          witness = await graph.rows(observer, cohort);
          normalization = normalize(other, witness, first === "manual" && other === "manual");
        }
        await graph.persisted(cohort, witness);
        assert.equal(await graph.digest(normalization), baseline);
      });
      pass(marker);
    }

    stage = "outer-visibility-rollback";
    await observer.close();
    observer = await session(context);
    graph = await graphReader(observer, source);
    const outer = cohortIds(11);
    await seedFresh(observer, ids, outer);
    const outerBefore = await graph.rows(observer, outer);
    assertFreshWitness(outerBefore, ids, outer);
    const outerBaseline = await graph.digest();
    await withWriters(context, observer, ids.actor, async (writer, waiter) => {
      await writer.command("BEGIN;");
      await manualResult(writer.command(manualSQL(ids, outer, "2")), ids, outer, "2");
      manualNormalization(outerBefore, await graph.rows(writer, outer), ids, outer, "2");
      assert.equal(await graph.digest(), outerBaseline);
      // The waiting call is itself inside an outer transaction; its ACK after
      // the first rollback remains invisible until its own transaction closes.
      await waiter.command("BEGIN;");
      const pending = waiter.command(manualSQL(ids, outer, "2", true));
      pending.catch(() => {});
      await observedBlock(observer, waiter, writer);
      assert.equal(await graph.digest(), outerBaseline);
      await writer.command("ROLLBACK;");
      await manualResult(pending, ids, outer, "2", true);
      manualNormalization(outerBefore, await graph.rows(waiter, outer), ids, outer, "2", true);
      assert.equal(await graph.digest(), outerBaseline);
      await waiter.command("ROLLBACK;");
      assert.equal(await graph.digest(), outerBaseline);
    });
    pass("outer-visibility-rollback");

    // Exact movement-only fault retargets a real independent item/business FK.
    // Hand12 must be visible after stock UPDATE, before insertion fails23503.
    // XX000 or a nonexistent actor FK cannot satisfy this test.
    for (const [index, column, marker] of [
      [12, "item_id", "late-item-fk-rollback"],
      [13, "business_id", "late-business-fk-rollback"],
    ]) {
      stage = marker;
      assert.ok(["item_id", "business_id"].includes(column));
      await observer.close();
      observer = await session(context);
      graph = await graphReader(observer, source);
      const cohort = cohortIds(index);
      await seedFresh(observer, ids, cohort);
      const before = await graph.rows(observer, cohort);
      assertFreshWitness(before, ids, cohort);
      const pristine = await graph.digest();
      await observer.command(`CREATE FUNCTION manual_stock_candidate.fail_movement_fk() RETURNS trigger
        LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $fault$
        BEGIN
          IF NEW.id IS DISTINCT FROM ${quotedUuid(cohort.movement)}
            OR NEW.item_id IS DISTINCT FROM ${quotedUuid(cohort.item)}
            OR NEW.business_id IS DISTINCT FROM ${quotedUuid(ids.business)}
            OR NOT EXISTS(SELECT 1 FROM public.business_inventory_items WHERE id=${quotedUuid(cohort.item)} AND qty_on_hand=12)
          THEN RAISE EXCEPTION USING ERRCODE='XX000', MESSAGE='Wrong synthetic fault boundary.'; END IF;
          NEW.${column}:='ffffffff-ffff-4fff-8fff-ffffffffffff'::uuid;
          RETURN NEW;
        END $fault$;
        REVOKE ALL ON FUNCTION manual_stock_candidate.fail_movement_fk() FROM PUBLIC,anon,authenticated,service_role;
        CREATE TRIGGER native_manual_late_fk BEFORE INSERT ON public.business_inventory_movements
          FOR EACH ROW EXECUTE FUNCTION manual_stock_candidate.fail_movement_fk();`);
      const faultBaseline = await graph.digest();
      const writer = await session(context, ids.actor);
      try {
        await expectedError(writer.command(manualSQL(ids, cohort, "2")), "23503");
        assert.deepEqual(await graph.rows(observer, cohort), before);
        assert.equal(await graph.digest(), faultBaseline);
      } finally {
        await writer.close();
      }
      await observer.command(
        "DROP TRIGGER native_manual_late_fk ON public.business_inventory_movements; DROP FUNCTION manual_stock_candidate.fail_movement_fk();",
      );
      assert.equal(await graph.digest(), pristine);
      pass(marker);
    }
    stage = "complete";
    pass("complete");
  } finally {
    await observer.close();
  }
}
async function closeAll() {
  await Promise.all([...active].map((value) => value.close()));
}
export async function runNativeManualStock(env = { ...process.env }, platform = process.platform) {
  stage = "admission";
  assert.ok(!interrupted);
  const context = validateContext(env, platform);
  validateFiles(context);
  try {
    await rehearse(context);
  } finally {
    await closeAll();
  }
  assert.ok(!interrupted && active.size === 0 && fatalSessionFailure === null);
  assert.equal(markerIndex, 15);
  process.stdout.write(REQUIRED_MANUAL_STOCK_MARKERS[15] + "\n");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const stop = () => {
    interrupted = true;
    process.exitCode = 1;
    void closeAll();
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  try {
    assert.deepEqual(process.argv.slice(2), ["--run"]);
    await runNativeManualStock();
    assert.ok(!interrupted);
  } catch (error) {
    process.stdout.write(safeFailure(stage, error));
    process.exitCode = 1;
  } finally {
    await closeAll();
    process.removeListener("SIGTERM", stop);
    process.removeListener("SIGINT", stop);
  }
}
