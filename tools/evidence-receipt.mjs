// Node.js 20+: offline PermissionCourt evidence receipts; no wallet or RPC access.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const SCHEMA = 'permissioncourt/evidence-v1';
const ADDRESS = /^0x[0-9a-f]{40}$/i;
const TX = /^0x[0-9a-f]{64}$/i;
const KEYS = ['network','contract','case_id','owner','mandate','action','signature','verdict','adjudication_tx'];
function requireThat(ok, message) { if (!ok) throw new Error(message); }
function exactKeys(value, keys) {
  requireThat(value && typeof value === 'object' && !Array.isArray(value), 'Expected object');
  requireThat(Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value,k)), 'Unexpected or missing fields');
}
function textField(value, max) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}
export function normalizeEvidence(input) {
  exactKeys(input, KEYS);
  requireThat(input.network === 'genlayer-studionet-61999', 'Unsupported network');
  requireThat(typeof input.contract === 'string' && ADDRESS.test(input.contract), 'Invalid contract');
  requireThat(typeof input.owner === 'string' && ADDRESS.test(input.owner), 'Invalid owner');
  requireThat(typeof input.case_id === 'string' && /^[A-Za-z0-9_-]{1,96}$/.test(input.case_id), 'Invalid case ID');
  requireThat(textField(input.mandate,2000) && textField(input.action,2000), 'Invalid mandate/action');
  requireThat(textField(input.signature,512), 'Invalid signature evidence');
  requireThat(['ALLOW','DENY','UNCERTAIN'].includes(input.verdict), 'Not an adjudicated verdict');
  requireThat(typeof input.adjudication_tx === 'string' && TX.test(input.adjudication_tx), 'Invalid transaction hash');
  // Preserve evidence text exactly; normalize only hexadecimal identifiers.
  return Object.fromEntries(KEYS.map(k => [k, ['contract','owner','adjudication_tx'].includes(k) ? input[k].toLowerCase() : input[k]]));
}
export function createReceipt(input) {
  const evidence = normalizeEvidence(input);
  const payload = {schema:SCHEMA,evidence};
  return {...payload, sha256:createHash('sha256').update(JSON.stringify(payload),'utf8').digest('hex')};
}
export function verifyReceipt(receipt) {
  exactKeys(receipt,['schema','evidence','sha256']);
  requireThat(receipt.schema === SCHEMA, 'Unsupported schema');
  requireThat(typeof receipt.sha256 === 'string' && /^[a-f0-9]{64}$/.test(receipt.sha256), 'Invalid digest');
  const expected = createReceipt(receipt.evidence);
  requireThat(receipt.sha256 === expected.sha256, 'Digest mismatch');
  return {integrity:'PASS',chain_authenticity:'NOT_VERIFIED',signature_authenticity:'NOT_VERIFIED',signature_kind:/^0x[0-9a-f]{130}$/i.test(expected.evidence.signature)?'EVM_SIGNATURE_SHAPED':'UNVERIFIED_TEXT_OR_PLACEHOLDER',verdict:expected.evidence.verdict,explorer_url:'https://explorer-studio.genlayer.com/tx/'+expected.evidence.adjudication_tx};
}
function selfTest() {
  const e={network:'genlayer-studionet-61999',contract:'0x'+'A1'.repeat(20),case_id:'TEST_1',owner:'0x'+'b2'.repeat(20),mandate:'One report, maximum 20 USD',action:' 49 USD plus subscription ',signature:'TEST_PLACEHOLDER_NOT_A_SIGNATURE',verdict:'DENY',adjudication_tx:'0x'+'c3'.repeat(32)};
  const r=createReceipt(e); let count=0;
  const check=(name,fn)=>{fn();count++;console.log('PASS '+name);};
  check('deterministic key ordering',()=>assert.deepEqual(r,createReceipt(Object.fromEntries(Object.entries(e).reverse()))));
  check('exact action text preserved',()=>assert.equal(r.evidence.action,e.action));
  check('hex case normalization',()=>assert.equal(r.evidence.contract,e.contract.toLowerCase()));
  check('integrity check passes',()=>assert.equal(verifyReceipt(r).integrity,'PASS'));
  check('placeholder never claimed authenticated',()=>assert.equal(verifyReceipt(r).signature_kind,'UNVERIFIED_TEXT_OR_PLACEHOLDER'));
  check('chain and signature verification not asserted',()=>{assert.equal(verifyReceipt(r).chain_authenticity,'NOT_VERIFIED');assert.equal(verifyReceipt(r).signature_authenticity,'NOT_VERIFIED');});
  check('tampered action rejected',()=>assert.throws(()=>verifyReceipt({...r,evidence:{...r.evidence,action:'changed'}}),/Digest mismatch/));
  check('tampered verdict rejected',()=>assert.throws(()=>verifyReceipt({...r,evidence:{...r.evidence,verdict:'ALLOW'}}),/Digest mismatch/));
  check('extra fields rejected',()=>assert.throws(()=>createReceipt({...e,extra:1}),/Unexpected/));
  check('open verdict rejected',()=>assert.throws(()=>createReceipt({...e,verdict:'OPEN'}),/Not an adjudicated/));
  check('wrong chain rejected',()=>assert.throws(()=>createReceipt({...e,network:'mainnet'}),/Unsupported network/));
  check('malformed tx rejected',()=>assert.throws(()=>createReceipt({...e,adjudication_tx:'0x12'}),/Invalid transaction/));
  check('signature-shaped text still unverified',()=>assert.equal(verifyReceipt(createReceipt({...e,signature:'0x'+'ab'.repeat(65)})).signature_authenticity,'NOT_VERIFIED'));
  console.log(`${count} checks passed; synthetic fixture only; no on-chain verification.`);
}
try {
  const [command,file] = process.argv.slice(2);
  if (command === '--self-test') selfTest();
  else if (['create','verify'].includes(command) && file) {
    const input=JSON.parse(readFileSync(file,'utf8'));
    console.log(JSON.stringify(command==='create'?createReceipt(input):verifyReceipt(input),null,2));
  } else if (command) throw new Error('Usage: node evidence-receipt.mjs --self-test | create input.json | verify receipt.json');
} catch (error) { console.error(error.message); process.exitCode=1; }
