/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  verifyViteClientEnvExposure,
  verifyRoomGuardsUnit,
  verifyLocalBroadcastChannelSync,
  verifyCrossOriginCloudMultiplayerFlow,
} from './multiplayerVerification.ts';

describe('Multiplayer (Mabar) End-to-End Automated Verification', () => {
  test('1. vite.config.ts exposes SUPABASE_URL & SUPABASE_PUBLISHABLE_KEY without leaking GEMINI_API_KEY', async () => {
    const res = await verifyViteClientEnvExposure();
    assert.strictEqual(res.supabaseUrlConfigured, true);
    assert.strictEqual(res.supabaseKeyConfigured, true);
    assert.strictEqual(res.geminiKeyHidden, true);
  });

  test('2. Room join guards reject empty, non-existent, finished, playing, full, and stale rooms', () => {
    verifyRoomGuardsUnit();
  });

  test('3. Local BroadcastChannel sync connects Host & Guest across threads', async () => {
    await verifyLocalBroadcastChannelSync();
  });

  test('4. Cross-origin Cloud Multiplayer flow connects isolated Host & Guest via Supabase', async () => {
    const res = await verifyCrossOriginCloudMultiplayerFlow();
    assert.strictEqual(res.roomCode, 'AUTO-TEST-01');
    assert.ok(res.syncedQuestionId.length > 0);
  });
});
