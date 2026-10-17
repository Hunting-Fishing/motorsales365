// UNAPPLIED fixed source composition only. Import/build performs local pinned
// reads, not SQL, native processes, connections, Auth, grants or app activation.
// All original base properties remain unchanged. The separate complete install
// vector is base75 + exact mixed inquiry candidate + exact whole manual SQL.
import assert from "node:assert/strict";
import fs from "node:fs";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { buildMixedReservationOrderSource } from "./mixed-reservation-order-source.mjs";

const root = new URL("../../", import.meta.url);
const sha = (value) => createHash("sha256").update(value).digest("hex");
export const MANUAL_SIGNATURE =
  "manual_stock_candidate.adjust(uuid,uuid,uuid,uuid,numeric,numeric,text)";
export const MANUAL_CANDIDATE_PIN = Object.freeze({
  path: "scripts/parts-stock/manual-adjustment-candidate.sql",
  bytes: 14436,
  sha256: "6b2899e15dc75ecffe943760604651aca9c63c22f4a7bc1bd4ca94bc8274b250",
});
const baseBuilderPins = Object.freeze([
  Object.freeze({
    path: "scripts/parts-stock/mixed-reservation-order-source.mjs",
    bytes: 6452,
    sha256: "4cc3686000aed8e9fc4143af7035b24439616837ba52ed4ae43a43d5f381d106",
  }),
  Object.freeze({
    path: "scripts/parts-stock/mixed-reservation-native-source.mjs",
    bytes: 17395,
    sha256: "02daec7bfa4ac89e24f7ae0c95820e869758f3c6b61fb6cb53e5617e527bf606",
  }),
]);

function readFixed(pin) {
  const url = new URL(pin.path, root);
  const stat = fs.statSync(url);
  assert.ok(stat.isFile() && stat.size > 0 && stat.size <= 64 * 1024, "Fixed source byte bound");
  // The only normalization is CRLF -> LF. Never trim, strip a transaction,
  // rewrite SQL, or accept a caller-provided path/hash/statement/seed/option.
  const sql = fs.readFileSync(url, "utf8").replace(/\r\n/g, "\n");
  assert.equal(Buffer.byteLength(sql, "utf8"), pin.bytes, `${pin.path}: exact LF byte length`);
  assert.equal(sha(sql), pin.sha256, `${pin.path}: whole LF source pin`);
  return sql;
}

function deepFreeze(value) {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

export function buildManualAdjustmentNativeSource() {
  // Refuse before inspecting an argument, accessor, proxy or option. The
  // imported base has fixed local reads too; neither API accepts runtime input.
  if (arguments.length !== 0) throw new Error("Fixed manual adjustment source takes no options.");
  for (const pin of baseBuilderPins) readFixed(pin);
  const manualCandidateSQL = readFixed(MANUAL_CANDIDATE_PIN);
  const base = buildMixedReservationOrderSource();
  assert.equal(base.setupStatements.length, 75);
  assert.equal(base.selectedSources.length, 49);
  assert.equal(base.tables.length, 14);
  assert.equal(base.metadata.setupStatementCount, 75);
  const installationStatements = [...base.setupStatements, base.candidateSQL, manualCandidateSQL];
  assert.equal(installationStatements.length, 77);
  return deepFreeze({
    ...base,
    manualCandidateSQL,
    manualSignature: MANUAL_SIGNATURE,
    manualCandidatePin: MANUAL_CANDIDATE_PIN,
    installationStatements,
    manualMetadata: {
      mode: "source-only-manual-adjustment-native-prerequisite-v1",
      sourceOnly: true,
      baseBuilderPins,
      baseSetupStatementCount: 75,
      installationStatementCount: 77,
      mixedCandidateInstallationIndex: 75,
      manualCandidateInstallationIndex: 76,
      selectedRetainedWholeSourceCount: 12,
      selectedRetainedSpanCount: 49,
      selectedTableCount: 14,
      selectedForeignKeyCount: 30,
      additionalPrivateCandidateSources: 1,
      nativePostgresExecuted: false,
      nativeIndependentSessionsVerified: false,
      realAuthVerified: false,
      nativeAuthorityVerified: false,
      currentCatalogParityVerified: false,
      currentTimestampBodyParityVerified: false,
      durableOperationVerified: false,
      idempotencyVerified: false,
      unknownOutcomeReconciliationVerified: false,
      fullRecoveryVerified: false,
      ordinaryExecutionGranted: false,
      appActivated: false,
      releaseAcceptance: false,
      limitations: [
        "This is fixed source-only preparation, NOT a native process, PostgreSQL17 session/lock/CAS/COMMIT/rollback/delete/FK trial or API/Auth acceptance.",
        "All fourteen selected tables, twelve retained whole sources, forty-nine spans, base75 actions/IDs/support/raw seed/ACLs remain unchanged; synthetic owner/id-only Auth/test.user/manager support is NOT native role/tenant authority.",
        "The retained timestamp body differs from the dated current catalog fingerprint; no current timestamp/full schema/default ACL/all-writer/phantom/deadlock parity or production fix is claimed.",
        "Both private candidate SQL documents are whole and unapplied; no ordinary execution, app adoption, native session, durable idempotency/unknown-outcome/full recovery or release gate is accepted.",
      ],
    },
  });
}
