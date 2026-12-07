import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const bookingPage = readFileSync(
  "artifacts/debi-sakti/src/components/DeityPujaBookingPage.tsx",
  "utf8",
);
const draftRoute = readFileSync(
  "artifacts/api-server/src/routes/puja-drafts.ts",
  "utf8",
);

function section(source: string, declaration: RegExp) {
  const match = source.match(declaration);
  assert.ok(match?.[1], "expected price catalog is present");
  return match[1];
}

test("Arpan and Dan/Seva popup catalogs use the revised selectable amounts", () => {
  const clientArpan = section(
    bookingPage,
    /const additionalFixedArpanOfferings = \[([\s\S]*?)\] as const;/,
  );
  const clientSeva = section(
    bookingPage,
    /const fixedDanSevaOfferings = \[([\s\S]*?)\] as const;/,
  );
  const serverArpan = section(
    draftRoute,
    /const arpanCatalog = \[([\s\S]*?)\] as const;/,
  );
  const serverSeva = section(
    draftRoute,
    /const sevaCatalog = \[([\s\S]*?)\] as const;/,
  );

  const arpanPrices = [
    ["red-garland", 150],
    ["mustard-oil", 150],
    ["black-sesame-urad-oil", 150],
    ["coconut", 150],
    ["fruit-basket", 250],
    ["sweet-prasad", 250],
    ["bhog", 350],
    ["bastra-shari", 950],
  ] as const;
  for (const [id, price] of arpanPrices) {
    assert.match(clientArpan, new RegExp(`id: '${id}',[^\\n]*price: ${price}`));
    assert.match(serverArpan, new RegExp(`id: "${id}",[^\\n]*price: ${price}`));
  }

  for (const [id, price] of [
    ["jeeva-seva", 250],
    ["prasad-seva", 950],
  ] as const) {
    assert.match(clientSeva, new RegExp(`id: '${id}',[^\\n]*price: ${price}`));
    assert.match(serverSeva, new RegExp(`id: "${id}",[^\\n]*price: ${price}`));
  }

  for (const catalog of [clientArpan, clientSeva, serverArpan, serverSeva]) {
    assert.doesNotMatch(catalog, /price:\s*(147|258|369|963)\b/);
  }

  for (const unchanged of ["₹550/-", "₹750/-", "₹1,100/-", "₹1,450/-"]) {
    assert.ok(bookingPage.includes(unchanged), `package price ${unchanged} remains unchanged`);
  }
  assert.ok(bookingPage.includes("Stated worth Rs.275/-"), "Basic Arpan Basket remains ₹275");
});
