import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATAPULT_CW,
  CATAPULT_GROUND_Y,
  getCatapultLevelSpec,
  TOTAL_CATAPULT_LEVELS,
} from './catapultLevels';

test('CatapultPhysicsGame provides at least 50 distinct valid levels', () => {
  assert.ok(TOTAL_CATAPULT_LEVELS >= 50, `Expected >= 50 levels, got ${TOTAL_CATAPULT_LEVELS}`);
  assert.equal(TOTAL_CATAPULT_LEVELS, 60);

  const signatures = new Set<string>();

  for (let i = 0; i < TOTAL_CATAPULT_LEVELS; i++) {
    const spec = getCatapultLevelSpec(i);
    assert.equal(spec.level, i + 1);
    assert.ok(spec.title.trim().length > 0, `Missing title at level ${i + 1}`);
    assert.ok(spec.ammo >= 3 && spec.ammo <= 7, `Invalid ammo ${spec.ammo} at level ${i + 1}`);

    const targets = spec.blocks.filter((b) => b.kind === 'target');
    assert.ok(targets.length >= 1, `Level ${i + 1} has zero targets`);

    for (let a = 0; a < spec.blocks.length; a++) {
      const b = spec.blocks[a];
      assert.ok(b.x >= 200, `Level ${i + 1} block ${a} too close to slingshot (x=${b.x})`);
      assert.ok(
        b.x + b.w <= CATAPULT_CW - 10,
        `Level ${i + 1} block ${a} overflows right edge (${b.x + b.w})`,
      );
      assert.ok(b.y >= 16, `Level ${i + 1} block ${a} too high (y=${b.y})`);
      assert.ok(
        b.y + b.h <= CATAPULT_GROUND_Y,
        `Level ${i + 1} block ${a} sinks below ground (${b.y + b.h})`,
      );

      // Verify no non-trivial overlaps between blocks at level start
      for (let c = a + 1; c < spec.blocks.length; c++) {
        const o = spec.blocks[c];
        const overlapX = Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x);
        const overlapY = Math.min(b.y + b.h, o.y + o.h) - Math.max(b.y, o.y);
        assert.ok(
          overlapX <= 2 || overlapY <= 2,
          `Level ${i + 1} blocks ${a} (${b.kind}) and ${c} (${o.kind}) overlap by ${overlapX}x${overlapY}`,
        );
      }
    }

    const sig = spec.blocks.map((b) => `${b.kind}:${b.x},${b.y},${b.w},${b.h}`).join('|');
    assert.ok(!signatures.has(sig), `Duplicate layout found at level ${i + 1}`);
    signatures.add(sig);
  }
});
