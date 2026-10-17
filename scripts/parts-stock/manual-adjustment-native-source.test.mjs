// New source composition contracts plus ONE always-closed PGlite rollback smoke.
// This is not the old twelve-group suite, native PostgreSQL17, independent
// sessions, real Auth/native authority, current schema or recovery acceptance.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { snapshot as baseSnapshot } from "./mixed-reservation-fixture.mjs";
import { buildMixedReservationOrderSource } from "./mixed-reservation-order-source.mjs";
import {
  buildManualAdjustmentNativeSource,
  MANUAL_CANDIDATE_PIN,
  MANUAL_SIGNATURE,
} from "./manual-adjustment-native-source.mjs";

const root = new URL("../../", import.meta.url);
const read = (path) => fs.readFileSync(new URL(path, root), "utf8").replace(/\r\n/g, "\n");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const options = { timeout: 30000, concurrency: false };
const flags = [
  "nativePostgresExecuted",
  "nativeIndependentSessionsVerified",
  "realAuthVerified",
  "nativeAuthorityVerified",
  "currentCatalogParityVerified",
  "currentTimestampBodyParityVerified",
  "durableOperationVerified",
  "idempotencyVerified",
  "unknownOutcomeReconciliationVerified",
  "fullRecoveryVerified",
  "ordinaryExecutionGranted",
  "appActivated",
  "releaseAcceptance",
];

test("preserves EVERY base property and exact full77 installation vector", () => {
  const base = buildMixedReservationOrderSource();
  const value = buildManualAdjustmentNativeSource();
  for (const key of Object.keys(base))
    assert.deepEqual(value[key], base[key], `Unchanged complete base property: ${key}`);
  assert.deepEqual(
    Object.keys(value)
      .filter((key) => !Object.hasOwn(base, key))
      .sort(),
    [
      "manualCandidateSQL",
      "manualSignature",
      "manualCandidatePin",
      "installationStatements",
      "manualMetadata",
    ].sort(),
  );
  assert.deepEqual(value.setupStatements, base.setupStatements);
  assert.deepEqual(value.metadata, base.metadata);
  assert.equal(value.metadata.setupStatementCount, 75);
  assert.equal(value.setupStatements.length, 75);
  assert.equal(value.tables.length, 14);
  assert.equal(value.selectedSources.length, 49);
  assert.deepEqual(value.installationStatements, [
    ...base.setupStatements,
    base.candidateSQL,
    read(MANUAL_CANDIDATE_PIN.path),
  ]);
  assert.equal(value.installationStatements.length, 77);
  assert.equal(value.installationStatements[75], base.candidateSQL);
  assert.equal(value.installationStatements[76], value.manualCandidateSQL);
  assert.equal(value.signature, base.signature, "Inquiry candidate signature is not overwritten");
  assert.equal(
    value.candidateSQL,
    base.candidateSQL,
    "Inquiry candidate source is not overwritten",
  );
});

test("pins whole manual SQL including its BEGIN/COMMIT and fixed base-builder sources", () => {
  const value = buildManualAdjustmentNativeSource();
  assert.deepEqual(MANUAL_CANDIDATE_PIN, {
    path: "scripts/parts-stock/manual-adjustment-candidate.sql",
    bytes: 14436,
    sha256: "6b2899e15dc75ecffe943760604651aca9c63c22f4a7bc1bd4ca94bc8274b250",
  });
  assert.equal(
    value.manualSignature,
    "manual_stock_candidate.adjust(uuid,uuid,uuid,uuid,numeric,numeric,text)",
  );
  assert.equal(value.manualSignature, MANUAL_SIGNATURE);
  const exact = read(MANUAL_CANDIDATE_PIN.path);
  assert.equal(Buffer.byteLength(exact), MANUAL_CANDIDATE_PIN.bytes);
  assert.equal(hash(exact), MANUAL_CANDIDATE_PIN.sha256);
  assert.equal(value.manualCandidateSQL, exact);
  assert.match(exact, /\nBEGIN;\nSET LOCAL search_path = pg_catalog, pg_temp;\n/);
  assert.match(exact, /\nCOMMIT;\n$/);
  for (const pin of value.manualMetadata.baseBuilderPins) {
    const text = read(pin.path);
    assert.equal(Buffer.byteLength(text), pin.bytes);
    assert.equal(hash(text), pin.sha256);
  }
  assert.deepEqual(
    value.manualMetadata.baseBuilderPins.map((pin) => pin.sha256),
    [
      "4cc3686000aed8e9fc4143af7035b24439616837ba52ed4ae43a43d5f381d106",
      "02daec7bfa4ac89e24f7ae0c95820e869758f3c6b61fb6cb53e5617e527bf606",
    ],
  );
});

test("refuses same-length manual source drift before composing installation SQL", (context) => {
  const target = new URL(MANUAL_CANDIDATE_PIN.path, root).href;
  const original = fs.readFileSync;
  let tamperedReads = 0;
  const reader = context.mock.method(fs, "readFileSync", (file, ...args) => {
    const result = Reflect.apply(original, fs, [file, ...args]);
    if (!(file instanceof URL) || file.href !== target) return result;
    assert.equal(typeof result, "string");
    assert.equal(result[0], "-");
    tamperedReads += 1;
    return "!" + result.slice(1); // Same bytes; only the hash may reject this.
  });
  try {
    assert.throws(() => buildManualAdjustmentNativeSource(), /whole LF source pin/);
    assert.equal(tamperedReads, 1);
  } finally {
    reader.mock.restore();
  }
});

test("refuses every argument before inspecting getters, descriptors or proxy options", () => {
  let inspected = 0;
  const getter = Object.defineProperty({}, "candidateSQL", {
    get() {
      inspected += 1;
      throw new Error("Caller accessor must not run");
    },
  });
  const proxy = new Proxy(
    {},
    {
      get() {
        inspected += 1;
        throw new Error("Caller get must not run");
      },
      ownKeys() {
        inspected += 1;
        throw new Error("Caller ownKeys must not run");
      },
      getOwnPropertyDescriptor() {
        inspected += 1;
        throw new Error("Caller descriptor must not run");
      },
    },
  );
  for (const args of [
    [undefined],
    [null],
    [{}],
    [getter],
    [proxy],
    ["SELECT 1"],
    [{ path: "other.sql" }],
    [{ seed: "caller" }],
    [false, proxy],
  ]) {
    assert.throws(
      () => Reflect.apply(buildManualAdjustmentNativeSource, null, args),
      /Fixed manual adjustment source takes no options\./,
    );
  }
  assert.equal(inspected, 0);
});

test("deep-freezes all nested results without changing base pessimistic metadata", () => {
  const value = buildManualAdjustmentNativeSource();
  function check(current) {
    if (!current || typeof current !== "object") return;
    assert.equal(Object.isFrozen(current), true);
    for (const child of Object.values(current)) check(child);
  }
  check(value);
  for (const mutate of [
    () => {
      value.installationStatements[0] = "SELECT 1";
    },
    () => {
      value.setupStatements.push("SELECT 1");
    },
    () => {
      value.tables[0][0] = "public";
    },
    () => {
      value.ids.actor = value.ids.outsider;
    },
    () => {
      value.manualCandidatePin.sha256 = "0".repeat(64);
    },
    () => {
      value.manualMetadata.baseBuilderPins[0].path = "other";
    },
    () => {
      value.manualMetadata.releaseAcceptance = true;
    },
    () => {
      value.manualMetadata.limitations.push("accepted");
    },
  ])
    assert.throws(mutate, TypeError);
  assert.deepEqual(value.metadata, buildMixedReservationOrderSource().metadata);
});

test("has no runtime/connection/SQL factory and never promotes source metadata into acceptance", () => {
  const text = read("scripts/parts-stock/manual-adjustment-native-source.mjs");
  assert.deepEqual(
    [...text.matchAll(/^import .+ from "([^"]+)";/gm)].map((match) => match[1]),
    [
      "node:assert/strict",
      "node:fs",
      "node:buffer",
      "node:crypto",
      "./mixed-reservation-order-source.mjs",
    ],
  );
  const executable = text.replace(/\/\/[^\n]*/g, "");
  assert.doesNotMatch(
    executable,
    /PGlite|child_process|node:net|https?:|process\.|fetch\(|spawn\(|\.exec\(|\.query\(|writeFile|mkdir|rmSync/,
  );
  assert.match(text, /stat\.isFile\(\)\s*&&\s*stat\.size > 0\s*&&\s*stat\.size <= 64 \* 1024/);
  assert.match(text, /assert\.equal\(\s*Buffer\.byteLength\(sql, "utf8"\),\s*pin\.bytes/);
  assert.match(text, /assert\.equal\(\s*sha\(sql\),\s*pin\.sha256/);
  assert.ok(
    text.indexOf("if (arguments.length !== 0)") <
      text.indexOf("for (const pin of baseBuilderPins)"),
  );
  const value = buildManualAdjustmentNativeSource();
  for (const flag of flags) assert.equal(value.manualMetadata[flag], false, flag);
  assert.equal(value.manualMetadata.sourceOnly, true);
  assert.equal(value.manualMetadata.baseSetupStatementCount, 75);
  assert.equal(value.manualMetadata.installationStatementCount, 77);
  assert.equal(value.manualMetadata.selectedRetainedWholeSourceCount, 12);
  assert.equal(value.manualMetadata.selectedRetainedSpanCount, 49);
  assert.equal(value.manualMetadata.selectedTableCount, 14);
  assert.equal(value.manualMetadata.selectedForeignKeyCount, 30);
  assert.equal(value.manualMetadata.additionalPrivateCandidateSources, 1);
  const limits = value.manualMetadata.limitations.join(" ");
  for (const limit of [
    "NOT a native process",
    "NOT native role/tenant authority",
    "timestamp body differs",
    "idempotency/unknown-outcome/full recovery",
  ])
    assert.ok(limits.includes(limit), limit);
});

async function selectedGraph(db) {
  const schemas =
    "('auth','public','shop_manager','mixed_reservation_candidate','manual_stock_candidate')";
  const queries = {
    candidateNamespace:
      "SELECT n.nspname,r.rolname owner,n.nspacl::text FROM pg_namespace n JOIN pg_roles r ON r.oid=n.nspowner WHERE n.nspname='manual_stock_candidate' ORDER BY 1",
    candidateRelations:
      "SELECT c.relname,c.relkind,r.rolname owner,c.relacl::text,c.relrowsecurity,c.relforcerowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner WHERE n.nspname='manual_stock_candidate' ORDER BY 1",
    candidateFunctions:
      "SELECT p.proname,pg_get_function_identity_arguments(p.oid) args,r.rolname owner,p.prosecdef,p.provolatile,p.proconfig,p.proacl::text,pg_get_functiondef(p.oid) definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_roles r ON r.oid=p.proowner WHERE n.nspname='manual_stock_candidate' ORDER BY 1,2",
    types: `SELECT n.nspname,t.typname,t.typtype,t.typcategory,r.rolname owner,t.typacl::text,t.typbasetype::regtype::text base,t.typtypmod,t.typnotnull,t.typdefault,COALESCE((SELECT jsonb_agg(e.enumlabel ORDER BY e.enumsortorder) FROM pg_enum e WHERE e.enumtypid=t.oid),'[]'::jsonb) labels FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace JOIN pg_roles r ON r.oid=t.typowner WHERE n.nspname IN ${schemas} ORDER BY 1,2`,
    defaultAcl:
      "SELECT r.rolname owner,COALESCE(n.nspname,'GLOBAL') scope,d.defaclobjtype,d.defaclacl::text FROM pg_default_acl d JOIN pg_roles r ON r.oid=d.defaclrole LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace ORDER BY 1,2,3",
    roles:
      "SELECT rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls,rolconnlimit,rolconfig FROM pg_roles ORDER BY rolname",
    memberships:
      "SELECT r.rolname role,m.rolname member,g.rolname grantor,a.admin_option,a.inherit_option,a.set_option FROM pg_auth_members a JOIN pg_roles r ON r.oid=a.roleid JOIN pg_roles m ON m.oid=a.member JOIN pg_roles g ON g.oid=a.grantor ORDER BY 1,2,3",
    settings:
      "SELECT current_setting('statement_timeout') statement_timeout,current_setting('lock_timeout') lock_timeout,current_setting('TimeZone') timezone,current_setting('row_security') row_security",
  };
  const extra = {};
  for (const [key, sql] of Object.entries(queries)) extra[key] = (await db.query(sql)).rows;
  return {
    base: await baseSnapshot(db),
    events: (
      await db.query("SELECT to_jsonb(t) row FROM public.parts_order_events t ORDER BY id")
    ).rows.map(({ row }) => row),
    extra,
  };
}

test(
  "ONE complete77-action memory composition retains selected14-table graph/30FK/private ACLs and rolls one manual pair back",
  options,
  async () => {
    const source = buildManualAdjustmentNativeSource();
    const db = new PGlite(); // Fresh memory only, no datadir/URL/process/hosted endpoint.
    try {
      await db.exec("SET statement_timeout='3s'; SET lock_timeout='1s';");
      let beforeManual;
      for (const [index, statement] of source.installationStatements.entries()) {
        if (index === 76) beforeManual = await selectedGraph(db);
        await db.exec(statement); // Exact whole documents; no transaction stripping.
      }
      const installed = await selectedGraph(db);
      assert.deepEqual(
        installed.base,
        beforeManual.base,
        "All base data/catalog/ACL/settings/sequence unchanged by manual installation",
      );
      assert.deepEqual(installed.events, beforeManual.events);
      for (const key of ["types", "defaultAcl", "roles", "memberships", "settings"])
        assert.deepEqual(installed.extra[key], beforeManual.extra[key], key);
      assert.deepEqual(
        Object.keys(installed.base.data).concat("public.parts_order_events"),
        source.tables.map(([schema, table]) => `${schema}.${table}`),
      );
      const fks = installed.base.catalog.constraints.filter(
        (constraint) => constraint.contype === "f",
      );
      assert.equal(fks.length, 30);
      for (const constraint of fks)
        assert.match(constraint.definition, /^FOREIGN KEY .* REFERENCES /);
      assert.ok(
        fks.some(
          (constraint) =>
            constraint.relname === "business_inventory_movements" &&
            constraint.definition.includes("ON DELETE CASCADE"),
        ),
      );
      assert.equal(installed.extra.candidateNamespace.length, 1);
      assert.equal(installed.extra.candidateRelations.length, 0);
      assert.equal(installed.extra.candidateFunctions.length, 1);
      const fn = installed.extra.candidateFunctions[0];
      assert.equal(fn.proname, "adjust");
      assert.equal(fn.prosecdef, false);
      assert.deepEqual(fn.proconfig, ["search_path=pg_catalog, pg_temp"]);
      assert.ok(fn.definition.includes("Stock adjustment failed."));
      const privileges = (
        await db.query(
          `SELECT r.rolname,
      has_schema_privilege(r.rolname,'manual_stock_candidate','USAGE') schema_usage,
      has_function_privilege(r.rolname,$1,'EXECUTE') execute,
      has_table_privilege(r.rolname,'auth.users','SELECT') auth_select,
      has_table_privilege(r.rolname,'auth.users','UPDATE') auth_update
      FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role') ORDER BY 1`,
          [source.manualSignature],
        )
      ).rows;
      assert.deepEqual(
        privileges,
        ["anon", "authenticated", "service_role"].map((rolname) => ({
          rolname,
          schema_usage: false,
          execute: false,
          auth_select: false,
          auth_update: false,
        })),
      );
      const beforeRollback = await selectedGraph(db);
      const movement = "81000000-0000-4000-8000-000000000201";
      await db.exec("BEGIN");
      try {
        await db.query("SELECT set_config('test.user',$1,true)", [source.ids.actor]);
        const result = (
          await db.query(
            `SELECT manual_stock_candidate.adjust($1,$2,$3,$4,10,2,$5) ack,
        to_jsonb(now()) transaction_at`,
            [
              source.ids.actor,
              source.ids.business,
              source.ids.item,
              movement,
              "Synthetic source rollback smoke",
            ],
          )
        ).rows[0];
        assert.deepEqual(result.ack, {
          accountId: source.ids.actor,
          businessId: source.ids.business,
          itemId: source.ids.item,
          movementId: movement,
          quantityBefore: "10.00",
          delta: "2.00",
          quantityAfter: "12.00",
          inquiryHolds: "0",
          orderHolds: "8.00",
          counterHolds: "0",
          protectedFloor: "8.00",
          mixedReservationAvailabilityAfter: "4.00",
          availableAfter: "4.00",
        });
        const pairs = (
          await db.query(
            "SELECT to_jsonb(m) || jsonb_build_object('delta',m.delta::text) row FROM public.business_inventory_movements m WHERE id=$1",
            [movement],
          )
        ).rows;
        assert.deepEqual(pairs, [
          {
            row: {
              id: movement,
              item_id: source.ids.item,
              business_id: source.ids.business,
              delta: "2.00",
              reason: "Synthetic source rollback smoke",
              tow_request_id: null,
              actor_id: source.ids.actor,
              created_at: result.transaction_at,
            },
          },
        ]);
        const changed = (
          await db.query(
            "SELECT qty_on_hand::text hand,updated_at FROM public.business_inventory_items WHERE id=$1",
            [source.ids.item],
          )
        ).rows[0];
        assert.equal(changed.hand, "12.00");
        assert.equal(
          new Date(changed.updated_at).toISOString(),
          new Date(result.transaction_at).toISOString(),
        );
      } finally {
        await db.exec("ROLLBACK");
      }
      const afterRollback = await selectedGraph(db);
      assert.equal(hash(JSON.stringify(afterRollback)), hash(JSON.stringify(beforeRollback)));
      assert.deepEqual(
        afterRollback,
        beforeRollback,
        "Complete selected graph, including manual ACL/definition, restored by rollback",
      );
      for (const flag of flags) assert.equal(source.manualMetadata[flag], false);
    } finally {
      await db.close();
    }
  },
);
