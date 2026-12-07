import assert from "node:assert/strict";
import test from "node:test";
import { calculateWatermarkPlacement } from "./satsang-media-watermark";

test("watermark placement stays in the bottom-right corner across media aspect ratios", () => {
  const markWidth = 788;
  const markHeight = 842;
  const frames = [
    { width: 1200, height: 1200, name: "square" },
    { width: 1080, height: 1920, name: "portrait" },
    { width: 1920, height: 1080, name: "landscape" },
  ];

  for (const frame of frames) {
    const placement = calculateWatermarkPlacement(frame.width, frame.height, markWidth, markHeight);
    assert.ok(placement.x > 0, `${frame.name} mark should be inset from the left edge`);
    assert.ok(placement.y > 0, `${frame.name} mark should be inset from the top edge`);
    assert.ok(placement.x + placement.width < frame.width, `${frame.name} mark should have right padding`);
    assert.ok(placement.y + placement.height < frame.height, `${frame.name} mark should have bottom padding`);
    assert.ok(Math.abs(placement.width / placement.height - markWidth / markHeight) < 0.0001, `${frame.name} mark should preserve its proportions`);
    assert.ok(Math.max(placement.width, placement.height) <= Math.min(frame.width, frame.height) * 0.115 + 0.001, `${frame.name} mark should stay discreet`);
  }
});
