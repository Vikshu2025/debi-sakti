import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { ServicePreview } from './components/ServicePreview';
import { acharyaSpecialisations } from './phase-one/content';
import { directory, entities, searchIndex } from './data';
import { serviceCatalog, toServiceDirectoryItem } from './service-catalog';

test('central catalogue contains only the three existing illustrative demo services', () => {
  assert.deepEqual(serviceCatalog.map(item => item.name), [
    'Devi Puja',
    'Sankalp & Archana',
    'Kriya',
  ]);
  assert.deepEqual(serviceCatalog.map(item => item.price.amount), [1501, 751, null]);
  assert.ok(serviceCatalog.every(item => item.lifecycleStatus === 'demo'));
  assert.deepEqual(serviceCatalog.map(item => item.price.status), ['illustrative-demo', 'illustrative-demo', 'unconfigured']);
  assert.deepEqual(serviceCatalog.map(item => item.duration.minutes), [45, 30, null]);
  assert.deepEqual(serviceCatalog.map(item => item.duration.status), [
    'illustrative-demo',
    'illustrative-demo',
    'unconfigured',
  ]);
});

test('unknown Bidhi, Acharya, availability and fulfilment configuration stays empty and inactive', () => {
  for (const item of serviceCatalog) {
    const isKriya = item.name === 'Kriya';
    assert.equal(item.bidhi.applies, isKriya ? true : null);
    assert.equal(item.bidhi.status, 'unconfigured');
    assert.deepEqual(item.bidhi.allowedOptions, isKriya ? ['Vedic Bidhi', 'Tantra Bidhi'] : []);
    assert.equal(item.requiredAcharyaSpecialisation, null);
    assert.equal(item.acharyaEligibility.status, 'unconfigured');
    assert.deepEqual(item.acharyaEligibility.requirements, []);
    assert.equal(item.availability.status, 'unconfigured');
    assert.deepEqual(item.availability.windows, []);
    assert.equal(item.fulfilment.status, 'unconfigured');
    assert.deepEqual(item.fulfilment.rules, []);
    assert.deepEqual(item.actions, {
      requestEnabled: false,
      bookingEnabled: false,
      checkoutEnabled: false,
      paymentEnabled: false,
    });
  }
  const yoga = acharyaSpecialisations.find(item => item.name === 'Yogacharya');
  assert.equal(yoga?.planned, true);
  assert.ok(serviceCatalog.every(item => item.requiredAcharyaSpecialisation !== 'Yogacharya'));
  assert.ok(serviceCatalog.every(item => !item.category.toLowerCase().includes('yoga')));
});

test('listing, detail and search consumers project the same catalogue records', () => {
  for (const item of serviceCatalog) {
    const projection = toServiceDirectoryItem(item);
    assert.deepEqual(entities.services.find(service => service.href === item.href), projection);
    assert.deepEqual(directory.find(service => service.href === item.href), projection);
    assert.equal(searchIndex.filter(result => result.href === item.href && result.name === item.name).length, 1);

    const html = renderToStaticMarkup(createElement(
      Router,
      { ssrPath: item.href },
      createElement(ServicePreview, { slug: item.id }),
    ));
    assert.ok(html.replaceAll('&amp;', '&').includes(item.name));
    if (item.price.amount === null) {
      assert.match(html, /Price not configured/);
    } else {
      assert.ok(html.includes(`₹${item.price.amount.toLocaleString('en-IN')} · illustrative/demo, not a confirmed live price`));
      assert.match(html, /illustrative\/demo, not a confirmed live price/);
    }
    if (item.name === 'Kriya') {
      assert.match(html, /Vedic Bidhi/);
      assert.match(html, /Tantra Bidhi/);
      assert.match(html, /not configured \/ not bookable/);
      assert.doesNotMatch(html, /Havan \/ Yagya/);
    } else {
      assert.match(html, /Applicability unconfigured; no approved options configured/);
    }
    assert.match(html, /Acharya eligibility/);
    assert.match(html, /Availability:.*unconfigured/);
    assert.match(html, /Fulfilment:.*unconfigured/);
    assert.match(html, /disabled/);
    assert.doesNotMatch(html, /<form/);
  }
});
