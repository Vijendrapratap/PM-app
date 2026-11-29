import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePageInput, pagesFromDocuments } from './projectPages';

test('project pages keep scope, exclusions, and list order', () => {
  const pages = pagesFromDocuments([
    { id: 'link', document_type: 'LINK:1', title: 'Drive', archived_at: null, versions: [] },
    { id: 'old', document_type: 'PAGE:old', title: 'Old scope', archived_at: '2026-01-01', versions: [] },
    {
      id: 'b', project_id: 'p1', document_type: 'PAGE:b', title: 'Billing', archived_at: null, updated_at: '2026-02-01',
      versions: [{ version: 1, content: 'Notes', structured_content: { scope: 'Invoices', outOfScope: 'Payroll', position: 2 }, updated_at: '2026-02-02' }],
    },
    {
      id: 'a', project_id: 'p1', document_type: 'PAGE:a', title: 'Scope', archived_at: null, updated_at: '2026-01-01',
      versions: [{ version: 1, content: 'Body', structured_content: { scope: 'Portal', outOfScope: 'Mobile app', position: 1 }, updated_at: '2026-01-02' }],
    },
  ]);

  assert.deepEqual(pages.map((page) => page.title), ['Scope', 'Billing']);
  assert.equal(pages[0].scope, 'Portal');
  assert.equal(pages[0].outOfScope, 'Mobile app');
  assert.equal(pages[1].body, 'Notes');
});

test('a page needs a title and keeps boundary text', () => {
  assert.equal('error' in normalizePageInput({ title: '   ' }), true);
  const result = normalizePageInput({ title: ' Scope ', scope: ' Checkout ', outOfScope: ' Refunds ', body: ' Decision ' });
  assert.equal('value' in result && result.value.title, 'Scope');
  assert.equal('value' in result && result.value.scope, 'Checkout');
  assert.equal('value' in result && result.value.outOfScope, 'Refunds');
});
